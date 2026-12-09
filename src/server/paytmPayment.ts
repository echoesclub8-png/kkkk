import crypto from 'crypto';
import QRCode from 'qrcode';
import type { PaytmTransactionStatus } from '../types';

export interface PaytmCredentials {
  mid: string;
  merchantKey: string;
  website: string;
  env: 'production' | 'staging';
  configured: boolean;
  midConfigured: boolean;
  keyConfigured: boolean;
  baseUrl: string;
}

export interface CreatePaytmOrderInput {
  orderId: string;
  userId: number;
  amountInr: number;
  callbackUrl: string;
  userEmail?: string | null;
  vpaFallback?: string | null;
  merchantName?: string | null;
}

export interface CreatePaytmOrderResult {
  mid: string;
  txnToken: string;
  paymentUrl: string;
  qrCodeData: string | null;
  status: PaytmTransactionStatus;
  expiresAt: Date;
}

export interface PaytmStatusResult {
  orderId: string;
  mid: string | null;
  status: PaytmTransactionStatus;
  rawStatus: string;
  respCode: string | null;
  respMsg: string | null;
  txnId: string | null;
  bankTxnId: string | null;
  paymentMode: string | null;
  txnAmount: number | null;
  rawPayload: string;
}

const PAYTM_IV = '@@@@&&&&####$$$$';

function resolveCipherAlgorithm(keyBuf: Buffer): 'aes-128-cbc' | 'aes-192-cbc' | 'aes-256-cbc' {
  if (keyBuf.length === 16) return 'aes-128-cbc';
  if (keyBuf.length === 24) return 'aes-192-cbc';
  if (keyBuf.length === 32) return 'aes-256-cbc';
  throw new Error('Invalid PAYTM_MERCHANT_KEY length: must be 16, 24, or 32 bytes for AES encryption.');
}

function generateSalt(length = 4): string {
  const chars = '9876543210ZYXWVUTSRQPONMLKJIHGFEDCBAabcdefghijklmnopqrstuvwxyz!@#$&_';
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

function encryptPaytm(input: string, merchantKey: string): string {
  const keyBuf = Buffer.from(merchantKey, 'utf8');
  const algo = resolveCipherAlgorithm(keyBuf);
  const cipher = crypto.createCipheriv(algo, keyBuf, Buffer.from(PAYTM_IV, 'utf8'));
  let encrypted = cipher.update(input, 'utf8', 'base64');
  encrypted += cipher.final('base64');
  return encrypted;
}

function decryptPaytm(encryptedBase64: string, merchantKey: string): string {
  const keyBuf = Buffer.from(merchantKey, 'utf8');
  const algo = resolveCipherAlgorithm(keyBuf);
  const decipher = crypto.createDecipheriv(algo, keyBuf, Buffer.from(PAYTM_IV, 'utf8'));
  let decrypted = decipher.update(encryptedBase64, 'base64', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

function formatParamsToPaytmString(params: Record<string, any>): string {
  const keys = Object.keys(params)
    .filter((k) => k !== 'CHECKSUMHASH' && k !== 'checksumhash')
    .sort();
  return keys
    .map((k) => {
      const val = params[k];
      if (val === null || val === undefined || String(val).toLowerCase() === 'null') {
        return '';
      }
      return String(val);
    })
    .join('|');
}

export function generatePaytmSignatureByString(paramsStr: string, merchantKey: string): string {
  const salt = generateSalt(4);
  const sha = crypto.createHash('sha256').update(`${paramsStr}|${salt}`).digest('hex');
  return encryptPaytm(`${sha}${salt}`, merchantKey);
}

export function generatePaytmSignature(params: Record<string, any> | string, merchantKey: string): string {
  const paramsStr = typeof params === 'string' ? params : formatParamsToPaytmString(params);
  return generatePaytmSignatureByString(paramsStr, merchantKey);
}

export function verifyPaytmSignatureByString(paramsStr: string, merchantKey: string, checksum: string): boolean {
  if (!checksum || !merchantKey) return false;
  try {
    const cleanChecksum = String(checksum).replace(/[\r\n\s]/g, '');
    const decrypted = decryptPaytm(cleanChecksum, merchantKey);
    if (decrypted.length < 5) return false;
    const salt = decrypted.slice(-4);
    const expectedHash = crypto.createHash('sha256').update(`${paramsStr}|${salt}`).digest('hex') + salt;
    const bufA = Buffer.from(expectedHash, 'utf8');
    const bufB = Buffer.from(decrypted, 'utf8');
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

export function verifyPaytmSignature(
  params: Record<string, any> | string,
  merchantKey: string,
  checksum: string
): boolean {
  const paramsStr = typeof params === 'string' ? params : formatParamsToPaytmString(params);
  return verifyPaytmSignatureByString(paramsStr, merchantKey, checksum);
}

export function resolvePaytmCredentials(fallbackMid?: string | null): PaytmCredentials {
  const mid = (
    process.env.PAYTM_MID ||
    process.env.PAYTM_MERCHANT_ID ||
    fallbackMid ||
    ''
  ).trim();
  const merchantKey = (
    process.env.PAYTM_MERCHANT_KEY ||
    process.env.PAYTM_API_KEY ||
    ''
  ).trim();
  const rawEnv = (process.env.PAYTM_ENV || 'production').toLowerCase().trim();
  const env: 'production' | 'staging' =
    rawEnv === 'staging' || rawEnv === 'stage' || rawEnv === 'test' ? 'staging' : 'production';
  const website = (process.env.PAYTM_WEBSITE || (env === 'staging' ? 'WEBSTAGING' : 'DEFAULT')).trim();
  const baseUrl = env === 'staging' ? 'https://securegw-stage.paytm.in' : 'https://securegw.paytm.in';

  const midConfigured = Boolean(mid);
  const keyConfigured = Boolean(merchantKey);

  return {
    mid,
    merchantKey,
    website,
    env,
    configured: midConfigured && keyConfigured,
    midConfigured,
    keyConfigured,
    baseUrl,
  };
}

export function normalizePaytmStatus(
  rawStatus?: string | null,
  respCode?: string | null,
  hasTxnId = false
): PaytmTransactionStatus {
  const s = String(rawStatus || '').toUpperCase().trim();
  const code = String(respCode || '').trim();
  if (s === 'TXN_SUCCESS' || s === 'SUCCESS' || (code === '01' && !s.includes('FAIL'))) {
    return 'completed';
  }
  if (s === 'EXPIRED') {
    return 'expired';
  }
  // Codes 331 (Order not initiated yet), 810 (Transaction not found yet while awaiting QR scan) are non-terminal
  if (code === '331' || code === '810' || s === 'OPEN') {
    return 'pending';
  }
  if (s === 'PROCESSING' || ((s === 'PENDING' || code === '400' || code === '402') && hasTxnId)) {
    return 'confirming';
  }
  if (s === 'PENDING' || code === '400' || code === '402') {
    return 'pending';
  }
  if (s === 'TXN_FAILURE' || s === 'FAILED' || s === 'FAIL') {
    return 'failed';
  }
  return 'pending';
}

async function postJsonWithTimeout(url: string, body: any, timeoutMs = 15000): Promise<{ ok: boolean; status: number; data: any }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const data = await resp.json().catch(() => ({}));
    return { ok: resp.ok, status: resp.status, data };
  } finally {
    clearTimeout(timer);
  }
}

async function generateQrDataUrl(payload: string | null): Promise<string | null> {
  if (!payload || !payload.trim()) return null;
  const trimmed = payload.trim();
  if (trimmed.startsWith('data:image/')) {
    return trimmed;
  }
  try {
    return await QRCode.toDataURL(trimmed, {
      width: 340,
      margin: 2,
      errorCorrectionLevel: 'M',
    });
  } catch {
    return null;
  }
}

export async function createPaytmQrCode(params: {
  vpa: string;
  merchantName: string;
  amountInr: number;
  orderId: string;
}): Promise<{ upiPayload: string; qrCodeData: string | null }> {
  const cleanVpa = params.vpa.trim();
  const cleanName = (params.merchantName || 'YouthSMM').trim();
  const amtStr = Number(params.amountInr).toFixed(2);
  const upiPayload = `upi://pay?pa=${encodeURIComponent(cleanVpa)}&pn=${encodeURIComponent(cleanName)}&am=${amtStr}&cu=INR&tr=${encodeURIComponent(params.orderId)}&tn=${encodeURIComponent(params.orderId)}`;
  const qrCodeData = await generateQrDataUrl(upiPayload);
  return { upiPayload, qrCodeData };
}

export async function createPaytmOrder(
  input: CreatePaytmOrderInput,
  fallbackMid?: string | null
): Promise<CreatePaytmOrderResult> {
  const creds = resolvePaytmCredentials(fallbackMid);
  if (!creds.configured) {
    throw new Error('Paytm Merchant credentials (PAYTM_MID and PAYTM_MERCHANT_KEY) are not configured on the server.');
  }

  const amountVal = Number(input.amountInr).toFixed(2);
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

  // 1. Try Paytm Official Dynamic UPI QR API first (before initiateTransaction to avoid Duplicate Order ID errors)
  let dynamicQrError = '';
  try {
    const qrBody: Record<string, any> = {
      mid: creds.mid,
      orderId: input.orderId,
      amount: amountVal,
      businessType: 'UPI_QR_CODE',
      posId: `YSMM_${input.userId}`,
    };
    const qrSig = generatePaytmSignature(JSON.stringify(qrBody), creds.merchantKey);
    const qrResp = await postJsonWithTimeout(
      `${creds.baseUrl}/paymentservices/qr/create`,
      {
        body: qrBody,
        head: {
          clientId: 'C11',
          version: 'v1',
          signature: qrSig,
        },
      },
      10000
    );

    const qrBodyResp = qrResp.data?.body || {};
    const qrInfo = qrBodyResp?.resultInfo || {};
    const rawQrData = qrBodyResp?.qrData ? String(qrBodyResp.qrData).trim() : '';
    const rawQrImage = qrBodyResp?.image ? String(qrBodyResp.image).trim() : '';

    if (qrResp.ok && (rawQrData || rawQrImage)) {
      const qrCodeData = rawQrData
        ? await generateQrDataUrl(rawQrData)
        : rawQrImage.startsWith('data:image/')
        ? rawQrImage
        : `data:image/png;base64,${rawQrImage}`;

      if (qrCodeData) {
        return {
          mid: creds.mid,
          txnToken: '',
          paymentUrl: rawQrData || '',
          qrCodeData,
          status: 'pending',
          expiresAt,
        };
      }
    }
    dynamicQrError = qrInfo?.resultMsg || qrResp.data?.message || '';
  } catch (err: any) {
    dynamicQrError = err?.message || '';
  }

  // 2. Fallback: Official Paytm Initiate Transaction (Standard PG / UPI Intent)
  const reqBody: Record<string, any> = {
    requestType: 'Payment',
    mid: creds.mid,
    websiteName: creds.website,
    orderId: input.orderId,
    callbackUrl: input.callbackUrl,
    txnAmount: {
      value: amountVal,
      currency: 'INR',
    },
    userInfo: {
      custId: `CUST_${input.userId}`,
      ...(input.userEmail ? { email: input.userEmail } : {}),
    },
  };

  const signature = generatePaytmSignature(JSON.stringify(reqBody), creds.merchantKey);
  const initUrl = `${creds.baseUrl}/theia/api/v1/initiateTransaction?mid=${encodeURIComponent(creds.mid)}&orderId=${encodeURIComponent(input.orderId)}`;

  const { ok, status, data } = await postJsonWithTimeout(initUrl, {
    body: reqBody,
    head: { signature },
  });

  const resultInfo = data?.body?.resultInfo || {};
  const txnToken = data?.body?.txnToken ? String(data.body.txnToken) : '';

  if (!ok || resultInfo.resultStatus === 'F' || !txnToken) {
    const errMsg =
      resultInfo.resultMsg ||
      dynamicQrError ||
      data?.message ||
      `Paytm Initiate Transaction error (${status})`;
    throw new Error(errMsg);
  }

  const paymentUrl = `${creds.baseUrl}/theia/api/v1/showPaymentPage?mid=${encodeURIComponent(creds.mid)}&orderId=${encodeURIComponent(input.orderId)}`;

  // Prefer UPI QR payload if merchant VPA is set, otherwise encode official Paytm order payment link
  let qrPayload = paymentUrl;
  if (input.vpaFallback && input.vpaFallback.trim()) {
    const cleanVpa = input.vpaFallback.trim();
    const cleanName = (input.merchantName || 'YouthSMM').trim();
    qrPayload = `upi://pay?pa=${encodeURIComponent(cleanVpa)}&pn=${encodeURIComponent(cleanName)}&am=${amountVal}&cu=INR&tr=${encodeURIComponent(input.orderId)}&tn=${encodeURIComponent(input.orderId)}`;
  }

  const qrCodeData = await generateQrDataUrl(qrPayload);

  return {
    mid: creds.mid,
    txnToken,
    paymentUrl,
    qrCodeData,
    status: 'pending',
    expiresAt,
  };
}

export async function fetchPaytmOrderStatus(
  orderId: string,
  fallbackMid?: string | null
): Promise<PaytmStatusResult> {
  const creds = resolvePaytmCredentials(fallbackMid);
  if (!creds.configured) {
    throw new Error('Paytm Merchant credentials are not configured on the server.');
  }

  const statusBody = {
    mid: creds.mid,
    orderId,
  };
  const signature = generatePaytmSignature(JSON.stringify(statusBody), creds.merchantKey);
  const { ok, status, data } = await postJsonWithTimeout(`${creds.baseUrl}/v3/order/status`, {
    body: statusBody,
    head: { signature },
  });

  const body = data?.body || {};
  const resultInfo = body?.resultInfo || {};
  if (!ok && !resultInfo.resultStatus && !body.txnId) {
    throw new Error(resultInfo.resultMsg || `Unable to check Paytm order status (${status})`);
  }

  const rawStatus = String(resultInfo.resultStatus || body.status || 'PENDING');
  const respCode = resultInfo.resultCode ? String(resultInfo.resultCode) : null;
  const respMsg = resultInfo.resultMsg ? String(resultInfo.resultMsg) : null;
  const txnId = body.txnId ? String(body.txnId) : null;

  return {
    orderId: body.orderId ? String(body.orderId) : orderId,
    mid: body.mid ? String(body.mid) : creds.mid,
    status: normalizePaytmStatus(rawStatus, respCode, Boolean(txnId)),
    rawStatus,
    respCode,
    respMsg,
    txnId,
    bankTxnId: body.bankTxnId ? String(body.bankTxnId) : null,
    paymentMode: body.paymentMode ? String(body.paymentMode) : null,
    txnAmount: body.txnAmount !== undefined && body.txnAmount !== null ? Number(body.txnAmount) : null,
    rawPayload: JSON.stringify(data),
  };
}

export function verifyPaytmWebhookOrCallback(params: {
  body: Record<string, any>;
  fallbackMid?: string | null;
}): {
  valid: boolean;
  reason?: string;
  event?: PaytmStatusResult;
} {
  const creds = resolvePaytmCredentials(params.fallbackMid);
  if (!creds.keyConfigured) {
    return { valid: false, reason: 'PAYTM_MERCHANT_KEY is not configured on the server.' };
  }

  const rawBody = params.body || {};

  // Format 1: Paytm Webhook v1 JSON ({ head: { signature }, body: { ... } })
  if (rawBody.head && rawBody.body && typeof rawBody.body === 'object') {
    const incomingSig = String(rawBody.head?.signature || '');
    if (!incomingSig) {
      return { valid: false, reason: 'Missing Paytm webhook head.signature.' };
    }
    const bodyStr = JSON.stringify(rawBody.body);
    if (!verifyPaytmSignature(bodyStr, creds.merchantKey, incomingSig)) {
      return { valid: false, reason: 'Invalid Paytm webhook cryptographic signature.' };
    }
    const b = rawBody.body;
    const incomingMid = b.mid || b.MID;
    if (creds.mid && incomingMid && String(incomingMid) !== creds.mid) {
      return { valid: false, reason: 'Paytm MID mismatch in webhook payload.' };
    }
    const rawStatus = String(b.resultInfo?.resultStatus || b.status || b.STATUS || '');
    const respCode = b.resultInfo?.resultCode ? String(b.resultInfo.resultCode) : b.RESPCODE ? String(b.RESPCODE) : null;
    const respMsg = b.resultInfo?.resultMsg ? String(b.resultInfo.resultMsg) : b.RESPMSG ? String(b.RESPMSG) : null;
    const txnId = b.txnId || b.TXNID ? String(b.txnId || b.TXNID) : null;

    return {
      valid: true,
      event: {
        orderId: String(b.orderId || b.ORDERID || ''),
        mid: incomingMid ? String(incomingMid) : creds.mid,
        status: normalizePaytmStatus(rawStatus, respCode, Boolean(txnId)),
        rawStatus,
        respCode,
        respMsg,
        txnId,
        bankTxnId: b.bankTxnId || b.BANKTXNID ? String(b.bankTxnId || b.BANKTXNID) : null,
        paymentMode: b.paymentMode || b.PAYMENTMODE ? String(b.paymentMode || b.PAYMENTMODE) : null,
        txnAmount: b.txnAmount !== undefined ? Number(b.txnAmount) : b.TXNAMOUNT !== undefined ? Number(b.TXNAMOUNT) : null,
        rawPayload: JSON.stringify(rawBody),
      },
    };
  }

  // Format 2: Paytm Standard Checkout Callback / Webhook POST (form-urlencoded or flat JSON with CHECKSUMHASH)
  const checksum = String(rawBody.CHECKSUMHASH || rawBody.checksumhash || '');
  if (!checksum) {
    return { valid: false, reason: 'Missing Paytm CHECKSUMHASH signature.' };
  }

  const isValid = verifyPaytmSignature(rawBody, creds.merchantKey, checksum);
  if (!isValid) {
    return { valid: false, reason: 'Invalid Paytm CHECKSUMHASH signature.' };
  }

  const incomingMid = rawBody.MID || rawBody.mid;
  if (creds.mid && incomingMid && String(incomingMid) !== creds.mid) {
    return { valid: false, reason: 'Paytm MID mismatch in callback payload.' };
  }

  const rawStatus = String(rawBody.STATUS || rawBody.status || '');
  const respCode = rawBody.RESPCODE ? String(rawBody.RESPCODE) : null;
  const respMsg = rawBody.RESPMSG ? String(rawBody.RESPMSG) : null;
  const txnId = rawBody.TXNID ? String(rawBody.TXNID) : null;

  return {
    valid: true,
    event: {
      orderId: String(rawBody.ORDERID || rawBody.orderId || ''),
      mid: incomingMid ? String(incomingMid) : creds.mid,
      status: normalizePaytmStatus(rawStatus, respCode, Boolean(txnId)),
      rawStatus,
      respCode,
      respMsg,
      txnId,
      bankTxnId: rawBody.BANKTXNID ? String(rawBody.BANKTXNID) : null,
      paymentMode: rawBody.PAYMENTMODE ? String(rawBody.PAYMENTMODE) : null,
      txnAmount: rawBody.TXNAMOUNT !== undefined ? Number(rawBody.TXNAMOUNT) : null,
      rawPayload: JSON.stringify(rawBody),
    },
  };
}
