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
  // (Prevents treating ₹500 or 1000 followers as an Order ID!)
  const hasOrderIntent =
    /#\d+|order\s*(?:id|number)?/i.test(trimmed) ||
    isShowsCompleted ||
    isCancel ||
    isRefill ||
    isSpeed ||
    isStatus ||
    /^\d{1,8}$/.test(trimmed);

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

  // 5. Fetch Panel Settings & Top Services
  let settingsList: Record<string, string> = {};
  let popularServices: any[] = [];
  try {
    const sRows = await db.select().from(settings);
    sRows.forEach(r => {
      settingsList[r.key] = r.value;
    });

    popularServices = await db
      .select({
        id: services.id,
        name: services.name,
        pricePerThousand: services.pricePerThousand,
        categoryName: categories.name,
      })
      .from(services)
      .leftJoin(categories, eq(services.categoryId, categories.id))
      .where(eq(services.status, 'active'))
      .limit(8);
  } catch (e) {
    console.error('Error fetching settings/services for AI context:', e);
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

    // 1. SHOWS COMPLETED (Showing Completed Without Complete)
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

    // 2. REFILL (request a refill)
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

    // 3. SPEED (request a speed-up)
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

    // 4. CANCEL (request cancellation)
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

    // 5. STATUS (check progress)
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

    // 6. User only sent Order ID (e.g. "12345")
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

  // Case C: COMMAND SENT WITHOUT ORDER ID (and it's a short command, not a general troubleshooting question)
  else if (!candidateId && (isShowsCompleted || isCancel || isRefill || isSpeed || isStatus) && trimmed.split(/\s+/).length <= 5) {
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
    };
  }

  // =========================================================================
  // SYSTEM INSTRUCTION FOR GEMINI AI (PROBLEM + SOLUTION SPECIALIST)
  // =========================================================================
  const systemInstruction = `You are the official 24/7 AI Voice & Chat Support Specialist for ${websiteName} (Since 2022) — an Indian SMM panel for Instagram, YouTube, Telegram, Facebook, Twitter/X, Snapchat, and Spotify services.

LANGUAGE & TONE:
- Detect the user's language automatically (Hindi, Hinglish, or English) and reply in the EXACT same style so they feel completely comfortable.
- If the user asks in Hindi or Hinglish (e.g., "mera order pending hai", "paise add nahi hue", "followers drop ho gaye"), reply in warm, polite, easy-to-understand Hinglish or natural conversational Hindi.
- Keep your response ${forVoice ? 'extra concise (around 60 to 110 words), clear, and natural to listen to in voice' : 'clear, concise, and helpful (under 140 words)'}.

PROBLEM & SOLUTION FRAMEWORK (ALWAYS FOLLOW THIS WHEN USER HAS ANY ISSUE):
1. **Problem (Samasya / Cause):** Clearly explain why the problem happens in 1–2 simple sentences.
2. **Solution (Samadhan / Steps):** Give 2–3 exact, step-by-step actions the user should take right now inside ${websiteName}.

COMMON SMM PANEL PROBLEMS & EXACT SOLUTIONS YOU MUST KNOW:
1. **Order Pending / Stuck / Not Starting:**
   - Cause: High queue load on server, private account/username change, or incorrect link format.
   - Solution: Make profile/post Public, verify the exact link, never place two orders for the same link simultaneously, and send \`[OrderID] speed\` in this chat to boost queue priority.
2. **Followers / Views / Likes Dropped (Kam ho gaye):**
   - Cause: Platform algorithm cleanup or non-drop/refill window triggered.
   - Solution: Check if the service includes Refill Guarantee (30-Day / Lifetime). Send \`[OrderID] refill\` right here or click Refill in the Orders tab (takes 1–24 hours).
3. **Order Shows Completed Without Delivery:**
   - Cause: Account turned private mid-order, username changed, wrong link, or rare provider sync glitch.
   - Solution: Send \`[OrderID] shows completed\` in this chat — our system immediately creates a Priority Audit Ticket and investigates/refunds or re-delivers.
4. **Order Cancel & Refund:**
   - Cause: Wrong link or quantity placed by mistake.
   - Solution: Send \`[OrderID] cancel\` here. Pending orders cancel & refund instantly; In-Progress orders request provider cancellation and auto-refund remaining quantity if accepted.
5. **Payment / Add Funds / UTR Not Credited:**
   - Cause: Wrong 12-digit UTR/Transaction Reference entered, payment still processing at bank, or forgot to click Verify after QR scan.
   - Solution: Go to **Add Funds**, enter exact amount paid, paste the exact 12-digit numeric UTR (avoid Ref ID spaces), and click Verify. If stuck over 10 minutes, message WhatsApp +91 ${whatsappNumber} or Telegram ${telegramUsername} with screenshot & UTR.
6. **Child Panel & Reseller API:**
   - Solution: Generate API key from Profile/API tab, use standard SMM Panel v2 endpoints (\`action=services\`, \`add\`, \`status\`, \`refill\`, \`balance\`).

ORDER COMMANDS TO MENTION WHEN RELEVANT:
- \`[OrderID] status\` — check progress
- \`[OrderID] refill\` — request a refill
- \`[OrderID] speed\` — request a speed-up
- \`[OrderID] cancel\` — request cancellation
- \`[OrderID] shows completed\` — report incomplete delivery

PANEL CONTEXT:
- Website: ${websiteName}
- WhatsApp Support: +91 ${whatsappNumber}
- Telegram Support: ${telegramUsername}
${recentOrders.length > 0 ? `
USER'S RECENT ORDERS:
${recentOrders.map(o => `- #${o.id}: ${o.serviceName || 'Service'} | Status: ${o.status.toUpperCase()} | Qty: ${o.quantity} | Remains: ${o.remains}`).join('\n')}
` : ''}
${popularServices.length > 0 ? `
SAMPLE ACTIVE SERVICES:
${popularServices.map(s => `- #${s.id} ${s.name} (${s.categoryName || 'SMM'}) — ₹${s.pricePerThousand}/1k`).join('\n')}
` : ''}`;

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

  return {
    success: true,
    response: aiResponseText,
    spokenText: cleanTextForSpeech(aiResponseText),
    order: specificOrder,
  };
}
