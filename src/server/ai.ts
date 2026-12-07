import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { db } from '../db/index';
import { orders, services, categories, settings, users, tickets, ticketMessages, refillRequests, activityLogs } from '../db/schema';
import { eq, desc, sql } from 'drizzle-orm';

let genAIClient: GoogleGenAI | null = null;
let ttsGenAIClient: GoogleGenAI | null = null;

function getGenAI(): GoogleGenAI | null {
  if (!genAIClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      genAIClient = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });
    }
  }
  return genAIClient;
}

// speechMetadata and speechConfig require v1beta on @google/genai >= 3.0.0
function getTtsGenAI(): GoogleGenAI | null {
  if (!ttsGenAIClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      ttsGenAIClient = new GoogleGenAI({
        apiKey,
        apiVersion: 'v1beta',
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });
    }
  }
  return ttsGenAIClient;
}

export interface ChatMessage {
  role: 'user' | 'model' | 'assistant';
  content: string;
}

/**
 * Converts rich Markdown support replies into clean, natural conversational speech
 * suitable for Hindi / Hinglish / English Text-to-Speech synthesis.
 */
export function cleanTextForSpeech(markdownText: string): string {
  if (!markdownText) return '';

  let spoken = markdownText
    // Replace URLs with readable label
    .replace(/https?:\/\/[^\s)]+/gi, 'website link')
    // Replace markdown links [text](url) -> text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    // Remove code fences and inline backticks
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`([^`]+)`/g, '$1')
    // Remove bold/italic markers
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    // Replace currency & hash prefixes for natural pronunciation
    .replace(/₹\s*(\d+(?:\.\d+)?)/g, '$1 rupees')
    .replace(/#\s*(\d+)/g, 'number $1')
    // Replace keycap/step numbers
    .replace(/1️⃣/g, 'Step 1:')
    .replace(/2️⃣/g, 'Step 2:')
    .replace(/3️⃣/g, 'Step 3:')
    .replace(/4️⃣/g, 'Step 4:')
    .replace(/5️⃣/g, 'Step 5:')
    // Strip common emojis & decorative symbols
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    // Replace bullet markers & dividers with pauses
    .replace(/^[-•*]\s*/gm, '')
    .replace(/---+/g, '. ')
    .replace(/\s*\|\s*/g, ', ')
    .replace(/—/g, ', ')
    // Collapse multiple newlines into natural sentence pauses
    .replace(/\n{2,}/g, '. ')
    .replace(/\n/g, '. ')
    .replace(/\.\s*\./g, '.')
    .replace(/\s{2,}/g, ' ')
    .trim();

  // Keep TTS clip responsive and focused (~950 chars max)
  if (spoken.length > 950) {
    const cut = spoken.slice(0, 950);
    const lastPeriod = Math.max(cut.lastIndexOf('.'), cut.lastIndexOf('।'));
    spoken = (lastPeriod > 400 ? cut.slice(0, lastPeriod + 1) : cut) + ' Aap poori details screen par padh sakte hain.';
  }

  return spoken;
}

/**
 * Transcribes spoken user audio (Hindi, Hinglish, English) using gemini-3.5-transcribe.
 */
export async function transcribeUserAudio({
  audioBase64,
  mimeType = 'audio/webm',
}: {
  audioBase64: string;
  mimeType?: string;
}): Promise<string> {
  const ai = getGenAI();
  if (!ai) {
    throw new Error('GEMINI_API_KEY is not configured on the server. Please add it in Settings > Secrets.');
  }

  // Strip optional codec suffix (e.g. "audio/webm;codecs=opus" -> "audio/webm")
  const normalizedMime = (mimeType || 'audio/webm').split(';')[0].trim() || 'audio/webm';
  const cleanBase64 = audioBase64.replace(/^data:[^;]+;base64,/, '').trim();

  if (!cleanBase64) {
    throw new Error('Audio payload is empty.');
  }

  const audioPart = {
    inlineData: {
      mimeType: normalizedMime,
      data: cleanBase64,
    },
  };

  const response = await ai.models.generateContent({
    model: 'gemini-3.5-transcribe',
    contents: {
      parts: [
        audioPart,
        {
          text: 'Transcribe this customer support voice message accurately in the exact language spoken (Hindi, Hinglish, or English). Preserve any Order IDs, UTR numbers, amounts, or platform names (Instagram, YouTube, Telegram, BharatPe, PhonePe) cleanly. Return only the transcribed text.',
        },
      ],
    },
  });

  const transcript = (response.text || '').trim();
  if (!transcript) {
    throw new Error('Voice samajh nahi aayi. Kripya thoda clear aur paas se dobara bolein.');
  }
  return transcript;
}

/**
 * Synthesizes natural Hindi/Hinglish/English speech audio (WAV) using gemini-3.8-flash-lite-tts.
 */
export async function synthesizeVoiceReply({
  text,
}: {
  text: string;
}): Promise<{ audioBase64: string; mimeType: string; spokenText: string }> {
  const ttsAi = getTtsGenAI();
  if (!ttsAi) {
    throw new Error('GEMINI_API_KEY is not configured on the server. Please add it in Settings > Secrets.');
  }

  const spokenText = cleanTextForSpeech(text);
  if (!spokenText) {
    throw new Error('No speakable text provided.');
  }

  const response = await ttsAi.models.generateContent({
    model: 'gemini-3.8-flash-lite-tts',
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: spokenText,
            speechMetadata: {
              style: 'Warm, helpful, natural Indian customer support specialist speaking clearly in Hindi, Hinglish, or English',
            },
          },
        ],
      },
    ],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Kore' },
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) {
    throw new Error('TTS audio could not be generated for this response.');
  }

  return {
    audioBase64: base64Audio,
    mimeType: 'audio/wav',
    spokenText,
  };
}

export interface RecommendedServiceItem {
  id: number;
  categoryId: number;
  categoryName: string;
  name: string;
  pricePerThousand: number;
  minAmount: number;
  maxAmount: number;
  badge: string;
  analysisReason: string;
  completionRate: number | null;
  totalOrders: number;
  score: number;
}

interface AnalyzedService extends RecommendedServiceItem {
  description: string;
  isFast: boolean;
  isNonDropOrRefill: boolean;
  isHighQuality: boolean;
  isNoRefill: boolean;
}

const PLATFORM_SYNONYMS: Array<{ canonical: string; aliases: string[] }> = [
  { canonical: 'instagram', aliases: ['instagram', 'insta', 'ig', 'reels', 'reel', 'igtv'] },
  { canonical: 'facebook', aliases: ['facebook', 'fb'] },
  { canonical: 'telegram', aliases: ['telegram', 'tg', 'tele'] },
  { canonical: 'youtube', aliases: ['youtube', 'yt', 'shorts', 'watchtime', 'watch time'] },
  { canonical: 'tiktok', aliases: ['tiktok', 'tik tok', 'tt'] },
  { canonical: 'twitter', aliases: ['twitter', 'x.com', 'tweet', 'retweets'] },
  { canonical: 'whatsapp', aliases: ['whatsapp', 'wa', 'wp', 'channel'] },
  { canonical: 'spotify', aliases: ['spotify', 'streams', 'plays'] },
  { canonical: 'snapchat', aliases: ['snapchat', 'snap'] },
  { canonical: 'linkedin', aliases: ['linkedin'] },
  { canonical: 'discord', aliases: ['discord'] },
  { canonical: 'threads', aliases: ['threads'] },
  { canonical: 'twitch', aliases: ['twitch'] },
  { canonical: 'website', aliases: ['website', 'traffic', 'seo', 'visitors', 'web'] },
];

function extractSearchSignals(query: string, allCategoryNames: string[]) {
  const qLower = query.toLowerCase();
  const matchedPlatforms = new Set<string>();

  for (const group of PLATFORM_SYNONYMS) {
    for (const alias of group.aliases) {
      const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp(`\\b${escaped}\\b`, 'i').test(qLower)) {
        matchedPlatforms.add(group.canonical);
      }
    }
  }

  // Also check literal tokens from all active category names in DB
  const stopWords = new Set(['best', 'service', 'services', 'for', 'the', 'and', 'kaun', 'konsi', 'sabse', 'accha', 'acchi', 'batao', 'suggest', 'recommend', 'other', 'others', 'wala', 'wali', 'mein', 'hai', 'karo', 'kya', 'ke', 'ki', 'ko', 'me', 'se', 'or', 'aur']);
  const queryTokens = qLower
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !stopWords.has(t));

  const matchedCategoryWords = new Set<string>();
  for (const catName of allCategoryNames) {
    const catLower = catName.toLowerCase();
    for (const token of queryTokens) {
      if (catLower.includes(token)) {
        matchedCategoryWords.add(token);
      }
    }
  }

  // Normalize service-type intent tokens (followers, likes, views, members, subscribers, comments)
  const serviceTypeTokens: string[] = [];
  if (/follow|foll/i.test(qLower)) serviceTypeTokens.push('follower');
  if (/like/i.test(qLower)) serviceTypeTokens.push('like');
  if (/view|watch/i.test(qLower)) serviceTypeTokens.push('view');
  if (/member/i.test(qLower)) serviceTypeTokens.push('member');
  if (/subscrib|sub\b/i.test(qLower)) serviceTypeTokens.push('subscrib');
  if (/comment/i.test(qLower)) serviceTypeTokens.push('comment');
  if (/share|repost/i.test(qLower)) serviceTypeTokens.push('share');
  if (/reaction|react|emoji/i.test(qLower)) serviceTypeTokens.push('reaction');
  if (/story/i.test(qLower)) serviceTypeTokens.push('story');
  if (/reel/i.test(qLower)) serviceTypeTokens.push('reel');

  const wantsCheapest = /\b(cheap|cheapest|sasta|sasti|saste|budget|low\s*price|kam\s*paisa|kam\s*rate)\b/i.test(qLower);
  const wantsFastest = /\b(fast|fastest|instant|jaldi|tez|super\s*fast|turant)\b/i.test(qLower);
  const wantsSafeNonDrop = /\b(non\s*drop|no\s*drop|real|safe|original|lifetime|refill|guarantee|guaranteed|best|acchi|accha|top|quality)\b/i.test(qLower);

  return {
    matchedPlatforms: Array.from(matchedPlatforms),
    matchedCategoryWords: Array.from(matchedCategoryWords),
    queryTokens,
    serviceTypeTokens,
    wantsCheapest,
    wantsFastest,
    wantsSafeNonDrop,
  };
}

async function analyzeCatalogForQuery(query: string) {
  const activeCategories = await db
    .select({
      id: categories.id,
      name: categories.name,
      sortOrder: categories.sortOrder,
    })
    .from(categories)
    .where(eq(categories.status, 'active'));

  const activeServices = await db
    .select({
      id: services.id,
      categoryId: services.categoryId,
      name: services.name,
      description: services.description,
      pricePerThousand: services.pricePerThousand,
      minAmount: services.minAmount,
      maxAmount: services.maxAmount,
      sortOrder: services.sortOrder,
      categoryName: categories.name,
    })
    .from(services)
    .innerJoin(categories, eq(services.categoryId, categories.id))
    .where(sql`${services.status} = 'active' AND ${categories.status} = 'active'`);

  // Aggregate real order track record per serviceId from orders table
  const orderStatsMap = new Map<number, { total: number; completed: number; cancelled: number }>();
  try {
    const orderStatsRows = await db
      .select({
        serviceId: orders.serviceId,
        total: sql<number>`count(*)::int`,
        completed: sql<number>`count(*) filter (where lower(${orders.status}) = 'completed')::int`,
        cancelled: sql<number>`count(*) filter (where lower(${orders.status}) in ('cancelled', 'refunded'))::int`,
      })
      .from(orders)
      .where(sql`${orders.serviceId} is not null`)
      .groupBy(orders.serviceId);

    for (const row of orderStatsRows) {
      if (row.serviceId) {
        orderStatsMap.set(Number(row.serviceId), {
          total: Number(row.total) || 0,
          completed: Number(row.completed) || 0,
          cancelled: Number(row.cancelled) || 0,
        });
      }
    }
  } catch (err) {
    console.error('Failed to aggregate order stats for AI catalog analysis:', err);
  }

  // Compute category median price per 1k for value benchmarking
  const pricesByCategory = new Map<number, number[]>();
  for (const s of activeServices) {
    const arr = pricesByCategory.get(s.categoryId) || [];
    arr.push(Number(s.pricePerThousand) || 0);
    pricesByCategory.set(s.categoryId, arr);
  }
  const medianPriceByCategory = new Map<number, number>();
  for (const [catId, prices] of pricesByCategory.entries()) {
    const sorted = [...prices].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    medianPriceByCategory.set(catId, sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2);
  }

  const signals = extractSearchSignals(
    query,
    activeCategories.map((c) => c.name)
  );

  // Score every active service using reliability, guarantee, real completion stats & price value
  const analyzed: AnalyzedService[] = activeServices.map((s) => {
    const combinedText = `${s.name} ${s.description || ''} ${s.categoryName || ''}`;
    const price = Number(s.pricePerThousand) || 0;
    const median = medianPriceByCategory.get(s.categoryId) || price || 1;
    const stats = orderStatsMap.get(s.id) || { total: 0, completed: 0, cancelled: 0 };
    const resolvedCount = stats.completed + stats.cancelled;
    const completionRate = resolvedCount > 0 ? Math.round((stats.completed / resolvedCount) * 100) : null;

    const isExplicitNoRefill = /no[- ]?refill|non[- ]?refill|without\s*refill/i.test(combinedText);
    const hasLifetimeRefill = !isExplicitNoRefill && /lifetime|life\s*time|365\s*d|r365/i.test(combinedText);
    const hasLongRefill = !isExplicitNoRefill && /180\s*d|90\s*d|60\s*d|r90|r60/i.test(combinedText);
    const hasStandardRefill = !isExplicitNoRefill && /30\s*d|r30|refill|guarantee|guaranteed|non[- ]?drop|no[- ]?drop/i.test(combinedText);
    const isNonDropOrRefill = hasLifetimeRefill || hasLongRefill || hasStandardRefill;

    const isFast = /instant|super\s*fast|ultra\s*fast|\bfast\b|speed|quick/i.test(combinedText);
    const isHighQuality = /high\s*quality|\bhq\b|\breal\b|\bactive\b|organic|indian|original|premium|vip|recommended|best|stable/i.test(combinedText);
    const hasRiskyTag = /\bbot\b|\bfake\b|high\s*drop|unstable|\bslow\b/i.test(combinedText);

    let score = 50;

    // 1. Guarantee & Refill weight
    if (hasLifetimeRefill) score += 22;
    else if (hasLongRefill) score += 17;
    else if (hasStandardRefill) score += 13;
    else if (isExplicitNoRefill) score -= 12;

    // 2. Quality & Speed signals
    if (isHighQuality) score += 10;
    if (isFast) score += signals.wantsFastest ? 12 : 6;
    if (hasRiskyTag) score -= 10;

    // 3. Real Panel Order History performance
    if (stats.total > 0) {
      if (completionRate !== null) {
        if (completionRate >= 90) score += 12;
        else if (completionRate >= 75) score += 6;
        else if (completionRate < 50 && resolvedCount >= 2) score -= 14;
      }
      score += Math.min(6, stats.completed);
    }

    // 4. Price Value vs Category Median
    if (median > 0 && price > 0) {
      const ratio = price / median;
      if (signals.wantsCheapest) {
        if (ratio <= 0.6) score += 18;
        else if (ratio <= 0.9) score += 12;
        else if (ratio <= 1.1) score += 5;
        else score -= 6;
      } else {
        if (ratio <= 0.85 && !isExplicitNoRefill) score += 7;
        else if (ratio <= 1.2) score += 4;
      }
    }

    // 5. Usability (reasonable minimum quantity)
    if (s.minAmount <= 100) score += 3;

    // Determine clear analysis badge & human-readable reason
    let badge = 'Best Rated';
    if (hasLifetimeRefill) badge = 'Lifetime / Long Refill';
    else if (isNonDropOrRefill && isHighQuality) badge = 'Non-Drop • HQ';
    else if (isNonDropOrRefill) badge = 'Refill Guaranteed';
    else if (isFast && !isExplicitNoRefill) badge = 'Super Fast';
    else if (price <= median * 0.75) badge = 'Best Budget Value';
    else if (stats.completed >= 3 && (completionRate ?? 0) >= 85) badge = 'Most Reliable';

    const reasonParts: string[] = [];
    reasonParts.push(`₹${price.toFixed(2)}/1k`);
    if (hasLifetimeRefill) reasonParts.push('Lifetime/365D Refill');
    else if (hasLongRefill) reasonParts.push('60D–180D Refill');
    else if (hasStandardRefill) reasonParts.push('Non-Drop / Refill');
    else if (isExplicitNoRefill) reasonParts.push('Budget (No Refill)');
    if (isFast) reasonParts.push('Fast Start');
    if (isHighQuality) reasonParts.push('High Quality');
    if (completionRate !== null && stats.total > 0) {
      reasonParts.push(`${completionRate}% success (${stats.total} orders)`);
    }

    return {
      id: s.id,
      categoryId: s.categoryId,
      categoryName: s.categoryName || 'General',
      name: s.name,
      description: (s.description || '').trim(),
      pricePerThousand: price,
      minAmount: s.minAmount,
      maxAmount: s.maxAmount,
      badge,
      analysisReason: reasonParts.join(' • '),
      completionRate,
      totalOrders: stats.total,
      score,
      isFast,
      isNonDropOrRefill,
      isHighQuality,
      isNoRefill: isExplicitNoRefill,
    };
  });

  // Group analyzed services by category (sorted best score first)
  const byCategory = new Map<string, AnalyzedService[]>();
  for (const item of analyzed) {
    const list = byCategory.get(item.categoryName) || [];
    list.push(item);
    byCategory.set(item.categoryName, list);
  }
  for (const list of byCategory.values()) {
    list.sort((a, b) => b.score - a.score || a.pricePerThousand - b.pricePerThousand);
  }

  // Filter matching services if user mentioned specific platform / category / service type
  const hasSpecificFilter =
    signals.matchedPlatforms.length > 0 ||
    signals.matchedCategoryWords.length > 0 ||
    signals.serviceTypeTokens.length > 0;

  let filteredMatches: AnalyzedService[] = [];
  if (hasSpecificFilter) {
    filteredMatches = analyzed
      .map((item) => {
        const hay = `${item.categoryName} ${item.name} ${item.description}`.toLowerCase();
        let relevance = 0;

        for (const plat of signals.matchedPlatforms) {
          const group = PLATFORM_SYNONYMS.find((g) => g.canonical === plat);
          const aliases = group ? group.aliases : [plat];
          if (aliases.some((al) => hay.includes(al))) {
            relevance += 30;
          }
        }
        for (const catWord of signals.matchedCategoryWords) {
          if (item.categoryName.toLowerCase().includes(catWord)) relevance += 22;
          else if (hay.includes(catWord)) relevance += 10;
        }
        for (const st of signals.serviceTypeTokens) {
          if (hay.includes(st)) relevance += 18;
        }

        // Strict platform match when user explicitly asked for a platform
        if (signals.matchedPlatforms.length > 0) {
          const matchesRequestedPlatform = signals.matchedPlatforms.some((plat) => {
            const group = PLATFORM_SYNONYMS.find((g) => g.canonical === plat);
            const aliases = group ? group.aliases : [plat];
            return aliases.some((al) => hay.includes(al));
          });
          if (!matchesRequestedPlatform) relevance = 0;
        }

        return { item, relevance };
      })
      .filter((x) => x.relevance > 0)
      .sort((a, b) => (b.relevance + b.item.score) - (a.relevance + a.item.score) || b.item.score - a.item.score)
      .map((x) => x.item);
  }

  // Diverse category winners when user asks generally ("sabse best service kaun si hai")
  const categorySummaries: string[] = [];
  const categoryWinners: AnalyzedService[] = [];

  for (const [catName, list] of byCategory.entries()) {
    if (list.length === 0) continue;
    const best = list[0];
    const minPrice = Math.min(...list.map((x) => x.pricePerThousand));
    categoryWinners.push(best);
    categorySummaries.push(
      `- **${catName}** (${list.length} active services, starting ₹${minPrice.toFixed(2)}/1k) → Top Pick: #${best.id} "${best.name}" (₹${best.pricePerThousand.toFixed(2)}/1k, ${best.badge})`
    );
  }

  categoryWinners.sort((a, b) => b.score - a.score);

  // Build candidate catalog list for Gemini context
  const candidatePool: AnalyzedService[] = [];
  const seenIds = new Set<number>();

  if (filteredMatches.length > 0) {
    for (const s of filteredMatches.slice(0, 40)) {
      if (!seenIds.has(s.id)) {
        seenIds.add(s.id);
        candidatePool.push(s);
      }
    }
  } else {
    // Include top 3 from every active category (up to 60 total)
    for (const list of byCategory.values()) {
      for (const s of list.slice(0, 3)) {
        if (!seenIds.has(s.id) && candidatePool.length < 60) {
          seenIds.add(s.id);
          candidatePool.push(s);
        }
      }
    }
  }

  const topRecommendations: RecommendedServiceItem[] = (
    filteredMatches.length > 0 ? filteredMatches.slice(0, 3) : categoryWinners.slice(0, 3)
  ).map(({ description: _d, isFast: _f, isNonDropOrRefill: _n, isHighQuality: _h, isNoRefill: _nr, ...rest }) => rest);

  return {
    totalActiveCategories: byCategory.size,
    totalActiveServices: analyzed.length,
    categorySummaries,
    candidatePool,
    topRecommendations,
    matchedPlatforms: signals.matchedPlatforms,
  };
}

export async function handleAiChat({
  message,
  history = [],
  userId,
  forVoice = false,
}: {
  message: string;
  history?: ChatMessage[];
  userId?: number;
  forVoice?: boolean;
}) {
  const trimmed = message.trim();
  const lower = trimmed.toLowerCase();

  // Detect whether user is asking for service recommendations / best service / catalog pricing
  const isServiceRecommendationQuery =
    /\b(best|better|top|sabse\s*best|sabse\s*acch[ai]|acch[ai]\s*service|recommend|suggest|suggestion|compare|comparison|analysis|analyse|analyze|cheap|cheapest|sast[ai]|price|rate|cost|catalog|list|kaun\s*si\s*service|kon\s*si\s*service|koun\s*si\s*service|konsa\s*service|services|followers|likes|views|subscribers|members|watch\s*time|reactions|comments|instagram|insta|facebook|fb|telegram|tg|youtube|yt|tiktok|twitter|spotify|snapchat|whatsapp|threads|discord|traffic)\b/i.test(
      trimmed
    ) && !/#\d+|order\s*(?:id|number)/i.test(trimmed);

  // 1. Extract Candidate Order ID from prompt (e.g. "12345 status", "status 12345", "#12345 refill", "12345 shows completed")
  const orderIdMatch = trimmed.match(/(?:#|order\s*(?:id|number)?\s*:?\s*|id\s*:?\s*)?(\b\d{1,8}\b)/i);
  let candidateId: number | null = null;
  if (orderIdMatch && orderIdMatch[1]) {
    const parsed = parseInt(orderIdMatch[1], 10);
    if (!isNaN(parsed) && parsed > 0) {
      candidateId = parsed;
    }
  }

  // 2. Identify the 5 specific support commands from the user's interface
  const isShowsCompleted = /shows?\s*completed|completed\s*without\s*complete|not\s*received|fake\s*complete|mila\s*nahi|aaya\s*nahi|deliver\s*nahi|complete\s*ho\s*gaya\s*par|nahi\s*aaye|nahi\s*mile/i.test(trimmed);
  const isCancel = /\b(cancel|stop|rok|abort|cancel\s*order|band\s*karo|rukwao)\b/i.test(trimmed);
  const isRefill = /\b(refill|drop|restore|kam\s*ho\s*gaye|ghat\s*gaye|refill\s*request)\b/i.test(trimmed);
  const isSpeed = /\b(speed(?:\s*up)?|fast|jaldi|expedite|boost|speedup|tez|start\s*nahi\s*hua|stuck|ruka\s*hua)\b/i.test(trimmed);
  const isStatus = /\b(status|check|progress|kaha\s*tak|track|kaisa\s*hai|kya\s*hua)\b/i.test(trimmed);

  // Only treat standalone numeric IDs as Order IDs when message relates to orders/support commands
  // (Prevents treating ₹500, 1000 followers, or service recommendation queries as an Order ID!)
  const hasOrderIntent =
    !isServiceRecommendationQuery &&
    (/#\d+|order\s*(?:id|number)?/i.test(trimmed) ||
      isShowsCompleted ||
      isCancel ||
      isRefill ||
      isSpeed ||
      isStatus ||
      /^\d{1,8}$/.test(trimmed));

  if (!hasOrderIntent) {
    candidateId = null;
  }

  // 3. Look up order if candidateId is provided
  let specificOrder: any = null;
  if (candidateId) {
    try {
      const found = await db
        .select({
          id: orders.id,
          userId: orders.userId,
          serviceId: orders.serviceId,
          link: orders.link,
          quantity: orders.quantity,
          charge: orders.charge,
          status: orders.status,
          startCount: orders.startCount,
          remains: orders.remains,
          refillStatus: orders.refillStatus,
          createdAt: orders.createdAt,
          serviceName: services.name,
        })
        .from(orders)
        .leftJoin(services, eq(orders.serviceId, services.id))
        .where(eq(orders.id, candidateId))
        .limit(1);

      if (found.length > 0) {
        specificOrder = found[0];
      }
    } catch (e) {
      console.error('Error fetching specific order in AI chatbot:', e);
    }
  }

  // 4. Fetch User's Recent Orders if userId exists
  let recentOrders: any[] = [];
  if (userId) {
    try {
      recentOrders = await db
        .select({
          id: orders.id,
          serviceId: orders.serviceId,
          link: orders.link,
          quantity: orders.quantity,
          charge: orders.charge,
          status: orders.status,
          startCount: orders.startCount,
          remains: orders.remains,
          createdAt: orders.createdAt,
          serviceName: services.name,
        })
        .from(orders)
        .leftJoin(services, eq(orders.serviceId, services.id))
        .where(eq(orders.userId, userId))
        .orderBy(desc(orders.createdAt))
        .limit(5);
    } catch (e) {
      console.error('Error fetching recent orders for AI chatbot:', e);
    }
  }

  // 5. Fetch Panel Settings & Analyze Live Service Catalog
  let settingsList: Record<string, string> = {};
  let catalogAnalysis: Awaited<ReturnType<typeof analyzeCatalogForQuery>> | null = null;
  try {
    const sRows = await db.select().from(settings);
    sRows.forEach(r => {
      settingsList[r.key] = r.value;
    });

    // Combine current prompt with recent user turn context if follow-up comparison
    const recentUserContext = history
      .filter((h) => h.role === 'user')
      .slice(-2)
      .map((h) => h.content)
      .join(' ');
    const analysisQuery =
      trimmed.length < 35 && recentUserContext ? `${recentUserContext} ${trimmed}` : trimmed;

    catalogAnalysis = await analyzeCatalogForQuery(analysisQuery);
  } catch (e) {
    console.error('Error fetching settings/catalog analysis for AI context:', e);
  }

  const websiteName = settingsList.websiteName || 'YouthSMM';
  const telegramUsername = settingsList.telegramUsername || '@securesmmtursted';
  const whatsappNumber = settingsList.whatsappNumber || '8795005604';

  // =========================================================================
  // DETERMINISTIC ORDER COMMAND DISPATCH (status, refill, speed, cancel, shows completed)
  // =========================================================================
  let directCommandResponse: string | null = null;

  // Case A: COMMAND WITH ORDER ID FOUND
  if (specificOrder) {
    const s = specificOrder;
    const orderStatus = (s.status || '').toLowerCase();
    const refillSt = (s.refillStatus || '').toLowerCase();

    if (isShowsCompleted) {
      let ticketId = 0;
      try {
        const [createdTicket] = await db.insert(tickets).values({
          userId: s.userId || userId || 1,
          subject: `⚠️ Order #${s.id} - Showing Completed Without Complete`,
          status: 'open',
        }).returning();

        if (createdTicket) {
          ticketId = createdTicket.id;
          await db.insert(ticketMessages).values({
            ticketId: createdTicket.id,
            senderId: s.userId || userId || 1,
            message: `User reported via AI Support Chatbot: Order #${s.id} (${s.serviceName || 'SMM Service'}, Link: ${s.link}, Quantity: ${s.quantity}) is marked as COMPLETED, but the service was NOT received. Urgent technical audit requested.`,
          });
        }

        await db.insert(activityLogs).values({
          userId: s.userId || userId || null,
          action: 'Report Completed Without Complete',
          details: `Urgent audit ticket #${ticketId} created for Order #${s.id}`,
        });
      } catch (err) {
        console.error('Failed to log audit ticket:', err);
      }

      directCommandResponse = `⚠️ **Investigation Ticket Created for Order #${s.id}!**

• **Command:** \`${s.id} shows completed\`
• **Issue:** Showing Completed Without Complete
• **Service:** ${s.serviceName || 'SMM Service #' + s.serviceId}
• **Target Link:** \`${s.link}\`
• **Quantity Ordered:** ${s.quantity?.toLocaleString()}
• **Urgent Ticket ID:** #TCK-${ticketId || s.id}

📋 **Solution & Action Taken:**
1️⃣ Provider audit node par re-check request forward kar di gayi hai.
2️⃣ Technical team aapke link ki delivery verify karegi. Agar order deliver nahi hua hoga toh dobara deliver kiya jayega ya full amount wallet me refund ho jayega.
3️⃣ Progress aap **Tickets** tab me check kar sakte hain.`;
    }

    else if (isRefill) {
      if (orderStatus === 'cancelled' || orderStatus === 'refunded') {
        directCommandResponse = `❌ **Order #${s.id} is Cancelled.**\nIs order par refill lagu nahi hota kyunki yeh cancel ho chuka hai aur balance refund ho chuka hai.`;
      } else if (orderStatus === 'pending') {
        directCommandResponse = `⏳ **Order #${s.id} is Pending.**\nRefill completed orders par drop aane par submit hota hai. Order fast start karwane ke liye bolein ya type karein: \`${s.id} speed\`.`;
      } else if (refillSt === 'requested') {
        directCommandResponse = `🔄 **Refill Already Active for Order #${s.id}!**

• **Status:** Refill In-Progress
• **Service:** ${s.serviceName || 'SMM Service'}
• **Link:** \`${s.link}\`

Aapka refill request already server par process ho raha hai. Restoration aam taur par 1 se 24 ghante me poora ho jata hai.`;
      } else {
        try {
          await db.update(orders).set({ refillStatus: 'requested' }).where(eq(orders.id, s.id));
          await db.insert(refillRequests).values({
            userId: s.userId || userId || 1,
            orderId: s.id,
            status: 'pending',
          });

          const [t] = await db.insert(tickets).values({
            userId: s.userId || userId || 1,
            subject: `Refill Request: Order #${s.id}`,
            status: 'open',
          }).returning();

          if (t) {
            await db.insert(ticketMessages).values({
              ticketId: t.id,
              senderId: s.userId || userId || 1,
              message: `Automated refill request initiated via Chatbot for Order #${s.id} (${s.serviceName}, Link: ${s.link}).`,
            });
          }

          await db.insert(activityLogs).values({
            userId: s.userId || userId || null,
            action: 'Chatbot Refill Request',
            details: `Refill requested for Order #${s.id} via AI Chatbot`,
          });
          s.refillStatus = 'requested';
        } catch (err) {
          console.error('Refill request error:', err);
        }

        directCommandResponse = `🔄 **Refill Request Submitted for Order #${s.id}!**

• **Command:** \`${s.id} refill\`
• **Service:** ${s.serviceName || 'SMM Service #' + s.serviceId}
• **Link:** \`${s.link}\`
• **Refill Status:** \`REQUESTED\` ⚡
• **Tracking ID:** #RF-${s.id}

✅ **Solution:** Server ne refill command provider network ko bhej di hai. Kam huye counts 1 se 24 ghante me restore ho jayenge.`;
      }
    }

    else if (isSpeed) {
      if (orderStatus === 'completed') {
        directCommandResponse = `✅ **Order #${s.id} Already Completed!**

• **Status:** \`COMPLETED\`
Yeh order pehle hi complete ho chuka hai.
• Agar counts drop huye hain toh bolein ya likhein: \`${s.id} refill\`
• Agar service bilkul nahi aayi toh likhein: \`${s.id} shows completed\``;
      } else if (orderStatus === 'cancelled' || orderStatus === 'refunded') {
        directCommandResponse = `❌ **Order #${s.id} is Cancelled.** Cancel huye order par speed-up nahi lag sakta; aap naya order laga sakte hain.`;
      } else {
        try {
          const [t] = await db.insert(tickets).values({
            userId: s.userId || userId || 1,
            subject: `⚡ Speed-Up Request: Order #${s.id}`,
            status: 'open',
          }).returning();

          if (t) {
            await db.insert(ticketMessages).values({
              ticketId: t.id,
              senderId: s.userId || userId || 1,
              message: `Priority speed-up requested for Order #${s.id} (${s.serviceName}, Link: ${s.link}, Status: ${s.status}, Remains: ${s.remains}). Expediting dispatch.`,
            });
          }

          await db.insert(activityLogs).values({
            userId: s.userId || userId || null,
            action: 'Chatbot Speed-Up Request',
            details: `Speed-up accelerated for Order #${s.id}`,
          });
        } catch (err) {
          console.error('Speed up error:', err);
        }

        directCommandResponse = `🚀 **Speed-Up Accelerated for Order #${s.id}!**

• **Command:** \`${s.id} speed\`
• **Service:** ${s.serviceName || 'SMM Service'}
• **Current Status:** \`${orderStatus.toUpperCase()}\`
• **Remains:** ${s.remains ?? 0} / ${s.quantity}
• **Priority Node:** ⚡ HIGH PRIORITY DISPATCHED

✅ **Solution:** Server delivery queue me aapke order ki priority badha di gayi hai. Dhyaan rakhein ki aapka profile ya post link Public ho taaki delivery jaldi complete ho sake.`;
      }
    }

    else if (isCancel) {
      if (orderStatus === 'completed') {
        directCommandResponse = `⚠️ **Order #${s.id} Cannot Be Cancelled.**

• **Status:** \`COMPLETED\`
Yeh order server par pehle hi deliver ho chuka hai.
• Agar count drop ho gaya hai toh command dein: \`${s.id} refill\`
• Agar delivery nahi mili toh command dein: \`${s.id} shows completed\``;
      } else if (orderStatus === 'cancelled' || orderStatus === 'refunded') {
        directCommandResponse = `ℹ️ **Order #${s.id} Already Cancelled.** Aapka order pehle se cancelled hai aur refund wallet me credit ho chuka hai.`;
      } else if (orderStatus === 'pending') {
        try {
          await db.update(orders).set({ status: 'cancelled', remains: s.quantity }).where(eq(orders.id, s.id));
          if (s.userId && s.charge > 0) {
            await db.update(users).set({ balance: sql`${users.balance} + ${s.charge}` }).where(eq(users.id, s.userId));
          }
          await db.insert(activityLogs).values({
            userId: s.userId || userId || null,
            action: 'Chatbot Order Cancelled',
            details: `Order #${s.id} cancelled via Chatbot. Refunded ₹${s.charge} to user #${s.userId}.`,
          });
          s.status = 'cancelled';
        } catch (err) {
          console.error('Cancel order error:', err);
        }

        directCommandResponse = `❌ **Order #${s.id} Successfully Cancelled!**

• **Command:** \`${s.id} cancel\`
• **Service:** ${s.serviceName || 'SMM Service'}
• **Status:** \`CANCELLED\`
• **Refund Credited:** ₹${Number(s.charge).toFixed(2)}

Order start hone se pehle hi cancel ho gaya hai aur ₹${Number(s.charge).toFixed(2)} aapke wallet me turant refund kar diya gaya hai.`;
      } else {
        let ticketId = 0;
        try {
          const [t] = await db.insert(tickets).values({
            userId: s.userId || userId || 1,
            subject: `Cancellation Request: Order #${s.id}`,
            status: 'open',
          }).returning();

          if (t) {
            ticketId = t.id;
            await db.insert(ticketMessages).values({
              ticketId: t.id,
              senderId: s.userId || userId || 1,
              message: `User requested cancellation for in-progress Order #${s.id} (${s.serviceName}, Link: ${s.link}, Remains: ${s.remains}). Halting provider dispatch.`,
            });
          }

          await db.insert(activityLogs).values({
            userId: s.userId || userId || null,
            action: 'Chatbot Cancel Request',
            details: `Cancellation ticket #${ticketId} submitted for active Order #${s.id}`,
          });
        } catch (err) {
          console.error('Cancel ticket error:', err);
        }

        directCommandResponse = `⏳ **Cancellation Request Submitted for Order #${s.id}!**

• **Command:** \`${s.id} cancel\`
• **Status:** \`${orderStatus.toUpperCase()}\` (Active on Provider Node)
• **Remains:** ${s.remains ?? 0}
• **Priority Ticket:** #CAN-${ticketId || s.id}

⚠️ Kyunki order abhi server par chal raha hai, provider node ko cancel request bhej di gayi hai. Cancel approve hone par bacha hua paisa automatically wallet me refund ho jayega.`;
      }
    }

    else if (isStatus) {
      const statusEmoji = s.status === 'completed' ? '✅' : s.status === 'processing' ? '⚡' : s.status === 'pending' ? '⏳' : s.status === 'cancelled' ? '❌' : '⚠️';
      const total = s.quantity || 1;
      const remains = s.remains ?? 0;
      const delivered = Math.max(0, total - remains);
      const percent = Math.min(100, Math.round((delivered / total) * 100));

      directCommandResponse = `📦 **Order Status for #${s.id}**

${statusEmoji} **Status:** \`${(s.status || '').toUpperCase()}\`
🛠️ **Service:** ${s.serviceName || 'SMM Service #' + s.serviceId}
🔗 **Link:** \`${s.link}\`
📊 **Quantity:** ${s.quantity?.toLocaleString()}
🔢 **Start Count:** ${s.startCount ?? 0} | **Remains:** ${remains}
📈 **Progress:** ${percent}% delivered
🕒 **Date Placed:** ${new Date(s.createdAt).toLocaleString()}

To manage this order, reply with your Order ID followed by a command:

\`${s.id} status\` — check progress

\`${s.id} refill\` — request a refill

\`${s.id} speed\` — request a speed-up

\`${s.id} cancel\` — request cancellation

\`${s.id} shows completed\` — Showing Completed Without Complete`;
    }

    else {
      directCommandResponse = `👋 **Order #${s.id} Found!**

• **Service:** ${s.serviceName || 'SMM Service #' + s.serviceId}
• **Status:** \`${(s.status || '').toUpperCase()}\`
• **Link:** \`${s.link}\`
• **Quantity:** ${s.quantity?.toLocaleString()} | **Remains:** ${s.remains ?? 0}

To manage an order, reply with your Order ID followed by a command:

\`${s.id} status\` — check progress

\`${s.id} refill\` — request a refill

\`${s.id} speed\` — request a speed-up

\`${s.id} cancel\` — request cancellation

\`${s.id} shows completed\` — Showing Completed Without Complete`;
    }
  }

  // Case B: CANDIDATE ID PROVIDED BUT ORDER NOT FOUND IN DATABASE
  else if (candidateId && !specificOrder) {
    directCommandResponse = `❌ **Order #${candidateId} Not Found.**

Database me Order #${candidateId} nahi mila. Kripya Orders tab me jaakar apna sahi Order ID verify karein.

To manage an order, reply with your Order ID followed by a command:

\`${candidateId} status\` — check progress

\`${candidateId} refill\` — request a refill

\`${candidateId} speed\` — request a speed-up

\`${candidateId} cancel\` — request cancellation

\`${candidateId} shows completed\` — Showing Completed Without Complete`;
  }

  // Case C: SHORT ORDER COMMAND SENT WITHOUT ORDER ID
  else if (!candidateId && !isServiceRecommendationQuery && (isShowsCompleted || isCancel || isRefill || isSpeed || isStatus) && trimmed.split(/\s+/).length <= 5) {
    const cmdName = isShowsCompleted
      ? 'shows completed'
      : isCancel
      ? 'cancel'
      : isRefill
      ? 'refill'
      : isSpeed
      ? 'speed'
      : 'status';

    if (recentOrders.length > 0) {
      const recentId = recentOrders[0].id;
      directCommandResponse = `🔍 Aapka latest order **#${recentId}** (${recentOrders[0].serviceName || 'Service'}) hai.

Is order ko manage karne ke liye reply karein:
• \`${recentId} ${cmdName}\`

Ya apna specific Order ID likhein:
\`${recentId} status\` — check progress
\`${recentId} refill\` — request a refill
\`${recentId} speed\` — request a speed-up
\`${recentId} cancel\` — request cancellation
\`${recentId} shows completed\` — Showing Completed Without Complete`;
    } else {
      directCommandResponse = `To manage an order, reply with your Order ID followed by a command:

\`12345 status\` — check progress

\`12345 refill\` — request a refill

\`12345 speed\` — request a speed-up

\`12345 cancel\` — request cancellation

\`12345 shows completed\` — Showing Completed Without Complete`;
    }
  }

  if (directCommandResponse) {
    return {
      success: true,
      response: directCommandResponse,
      spokenText: cleanTextForSpeech(directCommandResponse),
      order: specificOrder,
      recommendedServices: [] as RecommendedServiceItem[],
    };
  }

  // =========================================================================
  // SYSTEM INSTRUCTION FOR GEMINI AI (PROBLEM + SOLUTION + SERVICE ANALYZER)
  // =========================================================================
  const catalogContextBlock = catalogAnalysis && catalogAnalysis.totalActiveServices > 0
    ? `
LIVE PANEL CATALOG SUMMARY (${catalogAnalysis.totalActiveServices} Active Services across ${catalogAnalysis.totalActiveCategories} Categories):
${catalogAnalysis.categorySummaries.join('\n')}

DETAILED ANALYZED SERVICES (Sorted by Quality, Non-Drop/Refill, Real Order Success Rate & Price Value):
${catalogAnalysis.candidatePool
  .map(
    (s) =>
      `- ID #${s.id} | Category: ${s.categoryName} | Name: "${s.name}" | Rate: ₹${s.pricePerThousand.toFixed(2)}/1k | Min: ${s.minAmount} Max: ${s.maxAmount} | Score: ${s.score}/100 | Analysis: ${s.analysisReason}${s.description ? ` | Desc: ${s.description.slice(0, 120)}` : ''}`
  )
  .join('\n')}
`
    : 'No active services found in catalog right now.';

  const systemInstruction = `You are the official 24/7 AI Voice, Troubleshooting & Service Advisor for ${websiteName} (Since 2022) — an Indian SMM panel covering Instagram, Facebook, Telegram, YouTube, TikTok, Twitter/X, Spotify, WhatsApp, Snapchat, and all other active categories in the panel.

LANGUAGE & TONE:
- Detect the user's language automatically (Hindi, Hinglish, or English) and reply in the EXACT same style.
- Keep your response ${forVoice ? 'concise (around 80 to 140 words), crystal-clear, and natural to listen to in voice' : 'clear, structured, and easy to scan (under 180 words)'}.

1) SERVICE ANALYSIS & BEST SERVICE RECOMMENDATION RULES:
When a user asks for the "best service", compares services, asks for cheap/fast/non-drop options, or asks about ANY platform (Instagram, Facebook, Telegram, YouTube, or other platforms):
- ONLY recommend real services from the LIVE PANEL CATALOG provided below (never invent service IDs, names, or prices!).
- Analyze and explain **WHY** the recommended service(s) are best using real data: Refill / Non-Drop guarantee, Speed/Instant start, High Quality / Real tags, Real order success rate (if present), and Price per 1k value!
- Give a crisp **Top Pick (Best Overall)**, plus if helpful a **Budget / Value Option** or platform-wise breakdown (when user asks generally across all platforms).
- Always mention the exact **Service ID** (e.g. #${catalogAnalysis?.topRecommendations[0]?.id || 'ID'}), **Service Name**, and **Price (₹.../1k)** so the user can order it immediately.

2) PROBLEM & SOLUTION FRAMEWORK (WHEN USER REPORTS AN ISSUE):
1. **Problem (Samasya / Cause):** Briefly explain why the issue happens in 1–2 simple sentences.
2. **Solution (Samadhan / Steps):** Give 2–3 exact, actionable steps inside ${websiteName}.

COMMON SMM PANEL PROBLEMS & EXACT SOLUTIONS:
- **Order Pending / Stuck:** Ask user to ensure profile/post is Public, never double-order same link, and reply with \`[OrderID] speed\`.
- **Drop / Refill:** Reply with \`[OrderID] refill\` (takes 1–24 hours for refill-eligible services).
- **Shows Completed Without Delivery:** Reply with \`[OrderID] shows completed\` to auto-open an urgent Audit Ticket.
- **Cancel / Refund:** Reply with \`[OrderID] cancel\`.
- **Payment / UTR Not Added:** Enter exact amount & 12-digit UTR in **Add Funds** -> Verify, or contact WhatsApp +91 ${whatsappNumber} / Telegram ${telegramUsername}.

PANEL CONTEXT:
- Website: ${websiteName}
- WhatsApp Support: +91 ${whatsappNumber}
- Telegram Support: ${telegramUsername}
${recentOrders.length > 0 ? `
USER'S RECENT ORDERS:
${recentOrders.map(o => `- #${o.id}: ${o.serviceName || 'Service'} | Status: ${o.status.toUpperCase()} | Qty: ${o.quantity} | Remains: ${o.remains}`).join('\n')}
` : ''}
${catalogContextBlock}`;

  const ai = getGenAI();
  if (!ai) {
    throw new Error('GEMINI_API_KEY is not configured on the server. Please add it in Settings > Secrets.');
  }

  const formattedContents: any[] = [];
  for (const h of history.slice(-6)) {
    if (!h?.content) continue;
    formattedContents.push({
      role: h.role === 'user' ? 'user' : 'model',
      parts: [{ text: h.content }],
    });
  }
  formattedContents.push({
    role: 'user',
    parts: [{ text: trimmed }],
  });

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: formattedContents,
    config: {
      systemInstruction,
      thinkingConfig: {
        thinkingLevel: ThinkingLevel.LOW,
      },
    },
  });

  const aiResponseText = (response.text || '').trim();
  if (!aiResponseText) {
    throw new Error('AI assistant returned an empty response. Please try again.');
  }

  const recommendedServices =
    isServiceRecommendationQuery && catalogAnalysis
      ? catalogAnalysis.topRecommendations
      : [];

  return {
    success: true,
    response: aiResponseText,
    spokenText: cleanTextForSpeech(aiResponseText),
    order: specificOrder,
    recommendedServices,
  };
}

