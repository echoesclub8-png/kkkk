import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Bot,
  Send,
  X,
  Sparkles,
  RotateCcw,
  ExternalLink,
  Package,
  Zap,
  Maximize2,
  Minimize2,
  RefreshCw,
  Paperclip,
  Users,
  Megaphone,
  AlertTriangle,
  XCircle,
  Mic,
  Square,
  Volume2,
  VolumeX,
  Loader2,
  Trash2,
  Award,
  ArrowRight,
} from 'lucide-react';
import { getApiUrl, safeParseResponse } from '../lib/api.ts';
import { CuteBoyAiAvatar } from './CuteBoyAiAvatar.tsx';

export interface RecommendedServiceCard {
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

export interface ChatMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  spokenText?: string;
  order?: any;
  recommendedServices?: RecommendedServiceCard[];
  attachmentName?: string;
  isVoice?: boolean;
  timestamp: string;
}

interface AiChatBotProps {
  userId?: number;
  userName?: string;
  isDarkMode?: boolean;
  isEmbedded?: boolean;
  latestOrderId?: number;
  onNavigateTab?: (tab: string) => void;
  onSelectService?: (categoryId: number, serviceId: number) => void;
  whatsappNumber?: string;
  telegramUsername?: string;
  telegramChannel?: string;
  websiteName?: string;
}

function getPreferredAudioMimeType(): string {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return '';
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }
  return '';
}

function base64ToAudioBlobUrl(base64: string, mimeType = 'audio/wav'): string {
  const clean = base64.replace(/^data:[^;]+;base64,/, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result;
      if (typeof result === 'string') {
        const commaIdx = result.indexOf(',');
        resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
      } else {
        reject(new Error('Failed to encode audio recording.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read recorded audio.'));
    reader.readAsDataURL(blob);
  });
}

export const AiChatBot: React.FC<AiChatBotProps> = ({
  userId,
  isDarkMode = true,
  isEmbedded = false,
  latestOrderId,
  onNavigateTab,
  onSelectService,
  whatsappNumber = '8795005604',
  telegramUsername = '@securesmmtursted',
  telegramChannel = 'https://t.me/securesmmtursted',
  websiteName = 'YouthSMM',
}) => {
  const [isOpen, setIsOpen] = useState(isEmbedded);
  const [isExpanded, setIsExpanded] = useState(false);
  const [inputMessage, setInputMessage] = useState('');
  const [attachedFile, setAttachedFile] = useState<string | null>(null);
  const [hasNewMessageBounce, setHasNewMessageBounce] = useState(false);

  // Voice recording & playback states
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [voiceProcessing, setVoiceProcessing] = useState(false);
  const [playingMsgId, setPlayingMsgId] = useState<string | null>(null);
  const [ttsLoadingMsgId, setTtsLoadingMsgId] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordedChunksRef = useRef<BlobPart[]>([]);
  const discardRecordingRef = useRef<boolean>(false);
  const recordingTimerRef = useRef<number | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef<Record<string, string>>({});
  const messagesRef = useRef<ChatMessage[]>([]);

  const cleanPhone = whatsappNumber.replace(/[^0-9]/g, '') || '8795005604';
  const cleanTelegram = telegramUsername.replace(/^@/, '') || 'securesmmtursted';
  const telegramSupportUrl = telegramUsername?.startsWith('http') ? telegramUsername : `https://t.me/${cleanTelegram}`;
  const telegramOffersUrl = telegramChannel?.startsWith('http') ? telegramChannel : `https://t.me/${cleanTelegram}`;

  const sampleOrderId = latestOrderId || 12345;

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const welcomeText = `👋 Welcome to ${websiteName} Voice & AI Support!

Ab aap **type karke** ya **Mic (🎙️) dabakar bolkar** apni koi bhi problem pooch sakte hain — main aapko problem ka reason aur solution **likhkar aur voice me** dono tarah bataunga!

Quick Order Commands:

${sampleOrderId} status — check progress

${sampleOrderId} refill — request a refill

${sampleOrderId} speed — request a speed-up

${sampleOrderId} cancel — request cancellation

${sampleOrderId} shows completed — Showing Completed Without Complete`;

    return [
      {
        id: 'welcome-1',
        sender: 'bot',
        text: welcomeText,
        spokenText: `Welcome to ${websiteName} AI Voice Support. Ab aap mic button dabakar bolkar apni koi bhi problem pooch sakte hain, aur main aapko problem aur solution voice me bataunga.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ];
  });

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen || isEmbedded) {
      scrollToBottom();
    }
  }, [messages, isOpen, isEmbedded, isRecording, voiceProcessing]);

  // Stop active audio / mic streams cleanly on close or unmount
  const stopAudioPlayback = () => {
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current.currentTime = 0;
      audioPlayerRef.current = null;
    }
    setPlayingMsgId(null);
  };

  const cleanupRecordingResources = () => {
    if (recordingTimerRef.current) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    mediaRecorderRef.current = null;
    setIsRecording(false);
    setRecordingSeconds(0);
  };

  useEffect(() => {
    if (!isOpen && !isEmbedded) {
      stopAudioPlayback();
      if (isRecording && mediaRecorderRef.current) {
        discardRecordingRef.current = true;
        mediaRecorderRef.current.stop();
        cleanupRecordingResources();
      }
    }
  }, [isOpen, isEmbedded]);

  useEffect(() => {
    return () => {
      stopAudioPlayback();
      cleanupRecordingResources();
      Object.values(audioCacheRef.current).forEach((url) => {
        if (typeof url === 'string' && url.startsWith('blob:')) {
          URL.revokeObjectURL(url);
        }
      });
    };
  }, []);

  const playAudioUrl = (msgId: string, url: string) => {
    stopAudioPlayback();
    const audio = new Audio(url);
    audioPlayerRef.current = audio;
    setPlayingMsgId(msgId);

    audio.onended = () => {
      setPlayingMsgId((curr) => (curr === msgId ? null : curr));
      audioPlayerRef.current = null;
    };
    audio.onerror = () => {
      setPlayingMsgId((curr) => (curr === msgId ? null : curr));
      audioPlayerRef.current = null;
      setVoiceError('Audio play nahi ho paya. Kripya dobara Suney button dabayein.');
    };

    audio.play().catch((err) => {
      console.error('Audio playback blocked or failed:', err);
      setPlayingMsgId(null);
      audioPlayerRef.current = null;
      setVoiceError('Auto-play block hua hai — neeche "Suney" button par click karke voice sunein.');
    });
  };

  const playVoiceForMessage = async (
    msgId: string,
    text: string,
    preloadedBase64?: string | null,
    preloadedMimeType?: string | null
  ) => {
    if (playingMsgId === msgId) {
      stopAudioPlayback();
      return;
    }

    setVoiceError(null);

    if (preloadedBase64) {
      const url = base64ToAudioBlobUrl(preloadedBase64, preloadedMimeType || 'audio/wav');
      audioCacheRef.current[msgId] = url;
      playAudioUrl(msgId, url);
      return;
    }

    if (audioCacheRef.current[msgId]) {
      playAudioUrl(msgId, audioCacheRef.current[msgId]);
      return;
    }

    setTtsLoadingMsgId(msgId);
    try {
      const res = await fetch(getApiUrl('/api/ai/tts'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      const data = await safeParseResponse(res);
      if (!res.ok || !data?.audioBase64) {
        throw new Error(data?.error || 'Voice generate nahi ho saki.');
      }
      const url = base64ToAudioBlobUrl(data.audioBase64, data.mimeType || 'audio/wav');
      audioCacheRef.current[msgId] = url;
      playAudioUrl(msgId, url);
    } catch (err: any) {
      console.error('TTS playback error:', err);
      setVoiceError(err?.message || 'Voice reply generate karne me dikkat aayi.');
    } finally {
      setTtsLoadingMsgId((curr) => (curr === msgId ? null : curr));
    }
  };

  const handleToggleAutoSpeak = () => {
    setAutoSpeak((prev) => {
      const next = !prev;
      if (!next) stopAudioPlayback();
      return next;
    });
  };

  const quickPrompts = [
    { label: '🏆 Best Service kaun si hai?', query: 'Sabhi categories me analysis karke batao sabse best service kaun si hai?' },
    { label: '📸 Best Instagram Service', query: 'Instagram ke liye sabse best aur non-drop service suggest karo' },
    { label: '📘 Best Facebook Service', query: 'Facebook ke liye sabse best service analysis karke batao' },
    { label: '✈️ Best Telegram Service', query: 'Telegram ke liye sabse best aur reliable service kaun si hai?' },
    { label: `📊 ${sampleOrderId} status`, query: `${sampleOrderId} status` },
    { label: '⚠️ Order Pending / Stuck hai', query: 'Mera order pending ya stuck hai, problem aur solution batao' },
    { label: '💳 Payment Add Nahi Hua', query: 'Maine payment kar di par balance add nahi hua, kya karun?' },
    { label: '🔄 Followers Drop / Refill', query: 'Mere followers kam ho gaye hain, refill kaise milega?' },
    { label: `🚀 ${sampleOrderId} speed`, query: `${sampleOrderId} speed` },
  ];

  const handleSendMessage = async (customText?: string) => {
    const rawText = customText || inputMessage;
    if ((!rawText.trim() && !attachedFile) || loading || voiceProcessing) return;

    setVoiceError(null);
    let fullText = rawText.trim();
    if (attachedFile) {
      fullText = fullText ? `${fullText} [Attached File: ${attachedFile}]` : `[Attached File: ${attachedFile}]`;
    }

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: fullText,
      attachmentName: attachedFile || undefined,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const currentHistory = messagesRef.current.slice(-8).map((m) => ({
      role: m.sender === 'user' ? ('user' as const) : ('model' as const),
      content: m.text,
    }));

    setMessages((prev) => [...prev, userMsg]);
    if (!customText) setInputMessage('');
    setAttachedFile(null);
    setLoading(true);

    try {
      const res = await fetch(getApiUrl('/api/ai/chat'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: fullText,
          history: currentHistory,
          userId,
          forVoice: autoSpeak,
        }),
      });

      const data = await safeParseResponse(res);

      if (res.ok && data && data.response) {
        const botMsgId = `bot-${Date.now()}`;
        const botMsg: ChatMessage = {
          id: botMsgId,
          sender: 'bot',
          text: data.response,
          spokenText: data.spokenText,
          order: data.order,
          recommendedServices: Array.isArray(data.recommendedServices) ? data.recommendedServices : [],
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, botMsg]);
        if (!isOpen) {
          setHasNewMessageBounce(true);
          setTimeout(() => setHasNewMessageBounce(false), 1200);
        }
        if (autoSpeak) {
          playVoiceForMessage(botMsgId, data.spokenText || data.response);
        }
      } else {
        throw new Error(data?.error || 'Failed to get answer from AI assistant.');
      }
    } catch (err: any) {
      console.error('AI chat error:', err);
      const fallbackMsg: ChatMessage = {
        id: `bot-err-${Date.now()}`,
        sender: 'bot',
        text: err?.message
          ? `⚠️ ${err.message}\n\nAap direct WhatsApp (**+91 ${cleanPhone}**) ya Telegram (**@${cleanTelegram}**) par bhi help le sakte hain.`
          : `Sorry, temporary connection issue aaya. Aap Order ID type/speak kar sakte hain ya WhatsApp **+91 ${cleanPhone}** par contact karein.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, fallbackMsg]);
      if (!isOpen) {
        setHasNewMessageBounce(true);
        setTimeout(() => setHasNewMessageBounce(false), 1200);
      }
    } finally {
      setLoading(false);
    }
  };

  const sendVoiceBlobToAi = async (audioBlob: Blob, mimeType: string) => {
    setVoiceProcessing(true);
    setVoiceError(null);

    try {
      const audioBase64 = await blobToBase64(audioBlob);
      const history = messagesRef.current.slice(-8).map((m) => ({
        role: m.sender === 'user' ? ('user' as const) : ('model' as const),
        content: m.text,
      }));

      const res = await fetch(getApiUrl('/api/ai/voice-chat'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64,
          mimeType,
          history,
          userId,
          includeVoiceReply: autoSpeak,
        }),
      });

      const data = await safeParseResponse(res);
      if (!res.ok || !data?.response) {
        throw new Error(data?.error || 'Voice message process nahi ho saka.');
      }

      const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const userMsg: ChatMessage = {
        id: `user-voice-${Date.now()}`,
        sender: 'user',
        text: data.transcript || 'Voice message',
        isVoice: true,
        timestamp: nowTime,
      };
      const botMsgId = `bot-voice-${Date.now() + 1}`;
      const botMsg: ChatMessage = {
        id: botMsgId,
        sender: 'bot',
        text: data.response,
        spokenText: data.spokenText,
        order: data.order,
        recommendedServices: Array.isArray(data.recommendedServices) ? data.recommendedServices : [],
        timestamp: nowTime,
      };

      setMessages((prev) => [...prev, userMsg, botMsg]);

      if (autoSpeak && data.audioBase64) {
        playVoiceForMessage(botMsgId, data.spokenText || data.response, data.audioBase64, data.audioMimeType);
      } else if (autoSpeak && data.ttsError) {
        setVoiceError(data.ttsError);
      }
    } catch (err: any) {
      console.error('Voice chat error:', err);
      setVoiceError(err?.message || 'Voice samajh nahi aayi ya network issue aaya. Kripya dobara bolein.');
    } finally {
      setVoiceProcessing(false);
    }
  };

  const startVoiceRecording = async () => {
    if (isRecording || loading || voiceProcessing) return;
    setVoiceError(null);
    stopAudioPlayback();

    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      setVoiceError('Is browser me Microphone recording supported nahi hai. Kripya Chrome/Safari use karein.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const preferredMime = getPreferredAudioMimeType();
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      recordedChunksRef.current = [];
      discardRecordingRef.current = false;
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        const shouldDiscard = discardRecordingRef.current;
        const mimeType = recorder.mimeType || preferredMime || 'audio/webm';
        const chunks = [...recordedChunksRef.current];
        cleanupRecordingResources();

        if (shouldDiscard || chunks.length === 0) return;

        const audioBlob = new Blob(chunks, { type: mimeType });
        if (audioBlob.size < 400) {
          setVoiceError('Awaz bahut chhoti thi. Mic dabakar thoda clear bolein.');
          return;
        }
        await sendVoiceBlobToAi(audioBlob, mimeType);
      };

      recorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);

      recordingTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((sec) => {
          const next = sec + 1;
          if (next >= 45 && mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
            mediaRecorderRef.current.stop();
          }
          return next;
        });
      }, 1000);
    } catch (err: any) {
      console.error('Microphone access error:', err);
      cleanupRecordingResources();
      setVoiceError('Microphone permission allow nahi hai. Browser me mic access ON karein.');
    }
  };

  const stopAndSendRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      discardRecordingRef.current = false;
      mediaRecorderRef.current.stop();
    }
  };

  const cancelRecording = () => {
    discardRecordingRef.current = true;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    } else {
      cleanupRecordingResources();
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAttachedFile(file.name);
    }
  };

  const renderFormattedText = (content: string) => {
    const lines = content.split('\n');
    return (
      <div className="space-y-1.5 leading-relaxed text-xs sm:text-sm">
        {lines.map((line, idx) => {
          if (!line.trim()) return <div key={idx} className="h-1" />;

          const cmdMatch = line.trim().match(/^`?(\d+)\s+(status|refill|speed|cancel|shows completed)`?\s*—\s*(.*)$/i);
          if (cmdMatch) {
            const oId = cmdMatch[1];
            const cmdName = cmdMatch[2].toLowerCase();
            const desc = cmdMatch[3];
            const fullCmd = `${oId} ${cmdName}`;

            const badgeColor =
              cmdName === 'status' ? 'text-cyan-400 border-cyan-500/30 bg-cyan-500/10' :
              cmdName === 'refill' ? 'text-blue-400 border-blue-500/30 bg-blue-500/10' :
              cmdName === 'speed' ? 'text-amber-400 border-amber-500/30 bg-amber-500/10' :
              cmdName === 'cancel' ? 'text-rose-400 border-rose-500/30 bg-rose-500/10' :
              'text-purple-400 border-purple-500/30 bg-purple-500/10';

            return (
              <div
                key={idx}
                className={`my-1.5 p-2 rounded-xl border ${isDarkMode ? 'border-[#272B33] bg-[#14171D]/90' : 'border-gray-200 bg-gray-50'} flex items-center justify-between gap-2 shadow-xs`}
              >
                <div className="flex items-center space-x-2 min-w-0">
                  <code className={`font-mono text-[11px] sm:text-xs font-extrabold px-2 py-0.5 rounded-lg border ${badgeColor}`}>
                    {fullCmd}
                  </code>
                  <span className={`text-[11px] sm:text-xs truncate ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                    — {desc}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleSendMessage(fullCmd)}
                  className="px-2.5 py-1 text-[10px] sm:text-[11px] font-bold rounded-lg bg-red-600 hover:bg-red-700 text-white shrink-0 shadow-xs cursor-pointer active:scale-95 transition-transform"
                >
                  Send
                </button>
              </div>
            );
          }

          const isBullet = line.trim().startsWith('•') || line.trim().startsWith('-') || line.trim().startsWith('*');

          return (
            <div key={idx} className={`${isBullet ? 'pl-2 text-inherit' : 'text-inherit'}`}>
              <FormattedLine line={line} />
            </div>
          );
        })}
      </div>
    );
  };

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${mins}:${rem < 10 ? '0' : ''}${rem}`;
  };

  const chatContent = (
    <div className={`flex flex-col h-full ${isDarkMode ? 'bg-[#15181E] text-gray-100' : 'bg-white text-gray-900'} rounded-3xl overflow-hidden shadow-2xl border ${isDarkMode ? 'border-[#272B33]' : 'border-gray-200'}`}>
      {/* Header */}
      <div className={`px-4 py-3 ${isDarkMode ? 'bg-gradient-to-r from-red-700 via-red-600 to-rose-700' : 'bg-gradient-to-r from-red-600 to-rose-600'} text-white flex items-center justify-between shadow-sm gap-2`}>
        <div className="flex items-center space-x-2.5 min-w-0">
          <div className="relative shrink-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-white/10 backdrop-blur-xs flex items-center justify-center p-0.5 shadow-inner">
              <CuteBoyAiAvatar size={36} showOnlineDot={true} />
            </div>
          </div>
          <div className="min-w-0">
            <div className="flex items-center space-x-1.5">
              <h3 className="font-extrabold text-sm sm:text-base leading-tight tracking-tight truncate">{websiteName} AI Voice</h3>
              <span className="bg-white/20 text-white font-bold text-[9px] px-1.5 py-0.5 rounded-full uppercase tracking-wider shrink-0">24/7</span>
            </div>
            <p className="text-[11px] text-red-100 font-medium truncate">Bolkar Problem Poochein & Voice Solution Payein</p>
          </div>
        </div>

        <div className="flex items-center space-x-1 shrink-0">
          <button
            type="button"
            onClick={handleToggleAutoSpeak}
            className={`px-2.5 py-1.5 rounded-xl flex items-center space-x-1 text-[11px] font-bold transition-colors cursor-pointer ${
              autoSpeak ? 'bg-white text-red-700 shadow-xs' : 'bg-white/15 hover:bg-white/25 text-white'
            }`}
            title={autoSpeak ? 'Auto Voice Reply ON (Click to Mute)' : 'Auto Voice Reply OFF (Click to Enable)'}
          >
            {autoSpeak ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span className="hidden xs:inline">{autoSpeak ? 'Voice ON' : 'Muted'}</span>
          </button>

          {!isEmbedded && (
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-1.5 rounded-xl hover:bg-white/20 text-white/90 transition-colors cursor-pointer"
              title={isExpanded ? 'Minimize Window' : 'Expand Window'}
            >
              {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          )}

          {!isEmbedded && (
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1.5 rounded-xl hover:bg-white/20 text-white transition-colors cursor-pointer"
              title="Close Chat"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Messages Area */}
      <div className={`flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-4 ${isDarkMode ? 'bg-[#191C22]' : 'bg-gray-50/70'} scrollbar-thin`}>
        {messages.map((m) => {
          const isBot = m.sender === 'bot';
          const isPlaying = playingMsgId === m.id;
          const isTtsLoading = ttsLoadingMsgId === m.id;

          return (
            <div
              key={m.id}
              className={`flex items-start gap-2.5 ${isBot ? 'justify-start' : 'justify-end'}`}
            >
              {isBot && (
                <div className="w-8 h-8 rounded-full overflow-hidden flex items-center justify-center flex-shrink-0 shadow-xs mt-0.5 ring-1 ring-rose-300 dark:ring-rose-900/50 bg-[#FFE4E8]">
                  <CuteBoyAiAvatar size={32} />
                </div>
              )}

              <div className="max-w-[85%] sm:max-w-[80%] space-y-1.5">
                <div
                  className={`p-3.5 sm:p-4 rounded-2xl shadow-xs ${
                    isBot
                      ? isDarkMode
                        ? 'bg-[#15181E] border border-[#272B33] text-gray-200 rounded-tl-xs'
                        : 'bg-white border border-gray-200/90 text-gray-800 rounded-tl-xs'
                      : 'bg-red-600 text-white font-medium rounded-tr-xs ml-auto shadow-red-600/20'
                  }`}
                >
                  {isBot ? renderFormattedText(m.text) : (
                    <div>
                      {m.isVoice && (
                        <div className="mb-1 inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-black/20 text-[10px] font-bold text-white/95">
                          <Mic className="w-2.5 h-2.5" />
                          <span>Voice Message</span>
                        </div>
                      )}
                      <p className="text-xs sm:text-sm whitespace-pre-wrap">{m.text}</p>
                      {m.attachmentName && (
                        <div className="mt-1.5 inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-black/20 text-[11px] font-medium text-white/90">
                          <Paperclip className="w-3 h-3" />
                          <span>{m.attachmentName}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Live Order Card inside Chat Message */}
                {isBot && m.order && (
                  <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#15181E] border-red-500/30' : 'bg-red-50/60 border-red-200'} space-y-3 shadow-sm`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Package className="w-4 h-4 text-red-500" />
                        <span className="font-extrabold text-xs">Order #{m.order.id}</span>
                      </div>
                      <span
                        className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full ${
                          m.order.status === 'completed'
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : m.order.status === 'processing'
                            ? 'bg-blue-500/20 text-blue-400'
                            : m.order.status === 'pending'
                            ? 'bg-amber-500/20 text-amber-400'
                            : m.order.status === 'cancelled'
                            ? 'bg-rose-500/20 text-rose-400'
                            : 'bg-purple-500/20 text-purple-400'
                        }`}
                      >
                        {m.order.status}
                      </span>
                    </div>

                    <div className="text-xs space-y-1">
                      <div className="font-bold line-clamp-1">{m.order.serviceName || `Service #${m.order.serviceId}`}</div>
                      <div className={`text-[11px] truncate font-mono ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                        🔗 {m.order.link}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-gray-700/30 text-[11px] font-semibold text-center">
                      <div className={`p-1.5 rounded-xl ${isDarkMode ? 'bg-[#191C22]' : 'bg-white'}`}>
                        <div className="text-[9px] text-gray-400 uppercase">Quantity</div>
                        <div className="font-bold">{m.order.quantity?.toLocaleString()}</div>
                      </div>
                      <div className={`p-1.5 rounded-xl ${isDarkMode ? 'bg-[#191C22]' : 'bg-white'}`}>
                        <div className="text-[9px] text-gray-400 uppercase">Start Count</div>
                        <div className="font-bold">{m.order.startCount ?? 0}</div>
                      </div>
                      <div className={`p-1.5 rounded-xl ${isDarkMode ? 'bg-[#191C22]' : 'bg-white'}`}>
                        <div className="text-[9px] text-gray-400 uppercase">Remains</div>
                        <div className="font-bold text-red-500">{m.order.remains ?? 0}</div>
                      </div>
                    </div>

                    {/* 5 Order Management Commands */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-2 border-t border-gray-700/30">
                      <button
                        type="button"
                        onClick={() => handleSendMessage(`${m.order.id} status`)}
                        className="py-1.5 px-2 rounded-xl bg-cyan-600/90 hover:bg-cyan-600 text-white font-bold text-[11px] flex items-center justify-center space-x-1 cursor-pointer transition-colors shadow-xs"
                        title="Check Status"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Status</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSendMessage(`${m.order.id} refill`)}
                        className="py-1.5 px-2 rounded-xl bg-blue-600/90 hover:bg-blue-600 text-white font-bold text-[11px] flex items-center justify-center space-x-1 cursor-pointer transition-colors shadow-xs"
                        title="Request Refill"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Refill</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSendMessage(`${m.order.id} speed`)}
                        className="py-1.5 px-2 rounded-xl bg-amber-600/90 hover:bg-amber-600 text-white font-bold text-[11px] flex items-center justify-center space-x-1 cursor-pointer transition-colors shadow-xs"
                        title="Speed Up"
                      >
                        <Zap className="w-3 h-3" />
                        <span>Speed Up</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSendMessage(`${m.order.id} cancel`)}
                        className="py-1.5 px-2 rounded-xl bg-rose-600/90 hover:bg-rose-600 text-white font-bold text-[11px] flex items-center justify-center space-x-1 cursor-pointer transition-colors shadow-xs"
                        title="Cancel Order"
                      >
                        <XCircle className="w-3 h-3" />
                        <span>Cancel</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSendMessage(`${m.order.id} shows completed`)}
                        className="col-span-2 sm:col-span-4 py-1.5 px-2 rounded-xl bg-purple-600/90 hover:bg-purple-600 text-white font-bold text-[11px] flex items-center justify-center space-x-1.5 cursor-pointer transition-colors shadow-xs"
                        title="Report Showing Completed Without Complete"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Shows Completed Without Complete</span>
                      </button>
                    </div>

                    {onNavigateTab && (
                      <div className="pt-1 text-center">
                        <button
                          type="button"
                          onClick={() => onNavigateTab('orders')}
                          className={`w-full py-1 rounded-xl border text-[10px] font-bold ${isDarkMode ? 'border-gray-700 hover:bg-gray-800 text-gray-400' : 'border-gray-300 hover:bg-gray-100 text-gray-600'} cursor-pointer`}
                        >
                          Open in Orders Dashboard →
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Analyzed Top Service Recommendations inside Chat Message */}
                {isBot && m.recommendedServices && m.recommendedServices.length > 0 && (
                  <div className="space-y-2 pt-1">
                    {m.recommendedServices.map((svc, idx) => (
                      <div
                        key={`${m.id}-svc-${svc.id}`}
                        className={`p-3 rounded-2xl border ${
                          isDarkMode
                            ? 'bg-[#15181E] border-emerald-500/30 text-gray-100'
                            : 'bg-emerald-50/70 border-emerald-200 text-gray-900'
                        } space-y-2 shadow-xs`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap mb-1">
                              <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400">
                                <Award className="w-3 h-3" />
                                <span>{idx === 0 ? `Top Pick • ${svc.badge}` : svc.badge}</span>
                              </span>
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isDarkMode ? 'bg-[#191C22] text-gray-300' : 'bg-white text-gray-700'}`}>
                                #{svc.id} • {svc.categoryName}
                              </span>
                            </div>
                            <div className="text-xs font-extrabold leading-snug line-clamp-2">
                              {svc.name}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-xs sm:text-sm font-black text-emerald-500">
                              ₹{Number(svc.pricePerThousand).toFixed(2)}
                            </div>
                            <div className="text-[9px] text-gray-400 font-semibold">per 1,000</div>
                          </div>
                        </div>

                        <div className={`text-[11px] font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                          {svc.analysisReason} • Min {svc.minAmount} / Max {svc.maxAmount?.toLocaleString()}
                        </div>

                        {(onSelectService || onNavigateTab) && (
                          <button
                            type="button"
                            onClick={() => {
                              if (onSelectService) {
                                onSelectService(svc.categoryId, svc.id);
                              } else if (onNavigateTab) {
                                onNavigateTab('new-order');
                              }
                              if (!isEmbedded) {
                                setIsOpen(false);
                              }
                            }}
                            className="w-full py-2 px-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-[11px] flex items-center justify-center space-x-1.5 shadow-xs cursor-pointer active:scale-95 transition-transform"
                          >
                            <span>Order This Service</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <div className={`flex items-center gap-2 ${isBot ? 'justify-between' : 'justify-end'}`}>
                  <span className={`text-[10px] ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`}>
                    {m.timestamp}
                  </span>

                  {isBot && (
                    <button
                      type="button"
                      onClick={() => playVoiceForMessage(m.id, m.spokenText || m.text)}
                      disabled={isTtsLoading}
                      className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                        isPlaying
                          ? 'bg-red-600 text-white shadow-xs'
                          : isDarkMode
                          ? 'bg-[#272B33] hover:bg-red-600/20 text-gray-200 hover:text-red-400'
                          : 'bg-gray-200/80 hover:bg-red-100 text-gray-700 hover:text-red-700'
                      }`}
                      title={isPlaying ? 'Stop Voice' : 'Listen in Voice (Suney)'}
                    >
                      {isTtsLoading ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin" />
                          <span>Loading...</span>
                        </>
                      ) : isPlaying ? (
                        <>
                          <Square className="w-3 h-3 fill-current" />
                          <span>Stop Voice</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3 h-3" />
                          <span>Suney (Voice)</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* Typing / Voice Processing Indicator */}
        {(loading || voiceProcessing) && (
          <div className="flex items-center space-x-2 text-xs text-red-500 font-bold animate-pulse pl-10">
            <Bot className="w-4 h-4 animate-spin" />
            <span>{voiceProcessing ? 'Aapki voice sun raha hoon & solution bana raha hoon...' : 'YouthSMM AI solution taiyar kar raha hai...'}</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Dismissible Voice Error Notice */}
      {voiceError && (
        <div className="px-3 py-1.5 bg-red-600/15 border-t border-red-500/30 flex items-center justify-between gap-2 text-[11px] text-red-400 font-semibold">
          <span className="truncate">{voiceError}</span>
          <button
            type="button"
            onClick={() => setVoiceError(null)}
            className="text-red-400 hover:text-red-300 font-bold cursor-pointer shrink-0"
          >
            ✕
          </button>
        </div>
      )}

      {/* Quick Action Suggestion Chips */}
      <div className={`px-3 py-2 border-t ${isDarkMode ? 'bg-[#15181E] border-[#272B33]' : 'bg-gray-50 border-gray-200'} overflow-x-auto scrollbar-none flex gap-1.5`}>
        <button
          type="button"
          onClick={startVoiceRecording}
          disabled={loading || voiceProcessing || isRecording}
          className="whitespace-nowrap px-3 py-1 rounded-full text-[11px] font-extrabold transition-all cursor-pointer flex-shrink-0 bg-red-600 hover:bg-red-700 text-white shadow-xs flex items-center space-x-1"
        >
          <Mic className="w-3 h-3" />
          <span>Bolkar Poochein</span>
        </button>

        {quickPrompts.map((p, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => handleSendMessage(p.query)}
            disabled={loading || voiceProcessing || isRecording}
            className={`whitespace-nowrap px-2.5 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer flex-shrink-0 ${
              isDarkMode
                ? 'bg-[#191C22] hover:bg-red-600/20 hover:border-red-500/50 border border-[#272B33] text-gray-300 hover:text-white'
                : 'bg-white hover:bg-red-50 hover:border-red-300 border border-gray-200 text-gray-700 hover:text-red-700'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* WhatsApp & Telegram 2x2 Support Buttons Grid */}
      <div className={`px-3 pt-2.5 pb-1.5 ${isDarkMode ? 'bg-[#15181E]' : 'bg-gray-100/90'} border-t ${isDarkMode ? 'border-[#272B33]' : 'border-gray-200'}`}>
        <div className="grid grid-cols-2 gap-2">
          <a
            href={`https://wa.me/91${cleanPhone}?text=${encodeURIComponent('Hi YouthSMM AI Bot, I need instant assistance with my order/account.')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center space-x-2 py-2 px-3 rounded-2xl bg-[#22c55e] hover:bg-[#16a34a] text-white font-extrabold text-xs sm:text-sm shadow-md transition-all active:scale-95 cursor-pointer select-none"
          >
            <svg className="w-4 h-4 fill-white flex-shrink-0" viewBox="0 0 24 24">
              <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
            </svg>
            <span>WA Bot</span>
          </a>

          <a
            href={`https://wa.me/91${cleanPhone}?text=${encodeURIComponent('Hi YouthSMM! Please share the latest exclusive offers and bonus discounts.')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center space-x-2 py-2 px-3 rounded-2xl bg-[#22c55e] hover:bg-[#16a34a] text-white font-extrabold text-xs sm:text-sm shadow-md transition-all active:scale-95 cursor-pointer select-none"
          >
            <Users className="w-4 h-4" />
            <span>WA Offers</span>
          </a>

          <a
            href={telegramSupportUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center space-x-2 py-2 px-3 rounded-2xl bg-[#0284c7] hover:bg-[#0369a1] text-white font-extrabold text-xs sm:text-sm shadow-md transition-all active:scale-95 cursor-pointer select-none"
          >
            <svg className="w-4 h-4 fill-white flex-shrink-0" viewBox="0 0 24 24">
              <path d="M12 0c-6.627 0-12 5.373-12 12s5.373 12 12 12 12-5.373 12-12-5.373-12-12-12zm5.894 8.221l-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.446 1.394c-.14.18-.357.295-.6.295-.002 0-.003 0-.005 0l.213-3.054 5.56-5.022c.24-.213-.054-.334-.373-.121l-6.869 4.326-2.96-.924c-.643-.204-.657-.643.136-.953l11.57-4.458c.538-.196 1.006.128.832.941z"/>
            </svg>
            <span>TG Support</span>
          </a>

          <a
            href={telegramOffersUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center space-x-2 py-2 px-3 rounded-2xl bg-[#0284c7] hover:bg-[#0369a1] text-white font-extrabold text-xs sm:text-sm shadow-md transition-all active:scale-95 cursor-pointer select-none"
          >
            <Megaphone className="w-4 h-4" />
            <span>TG Offers</span>
          </a>
        </div>
      </div>

      {/* Hidden File Input for Attachment */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileUpload}
        className="hidden"
        accept="image/*,.pdf,.txt"
      />

      {/* Attached File Preview Badge */}
      {attachedFile && (
        <div className={`px-3 py-1.5 flex items-center justify-between text-xs font-semibold ${isDarkMode ? 'bg-[#191C22] text-gray-200' : 'bg-gray-200 text-gray-800'}`}>
          <div className="flex items-center space-x-2 truncate">
            <Paperclip className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
            <span className="truncate">{attachedFile}</span>
          </div>
          <button
            type="button"
            onClick={() => setAttachedFile(null)}
            className="text-gray-400 hover:text-red-500 font-bold ml-2 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Composer: Voice Recording Active Mode OR Standard Input + Mic + Send */}
      {isRecording ? (
        <div className={`p-2.5 sm:p-3 border-t ${isDarkMode ? 'bg-[#15181E] border-[#272B33]' : 'bg-white border-gray-200'} flex items-center justify-between gap-2`}>
          <div className="flex items-center space-x-2.5 min-w-0 flex-1 px-3 py-2 rounded-2xl bg-red-600/15 border border-red-500/40">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-red-500 truncate">
                Sun raha hoon... ({formatTimer(recordingSeconds)})
              </div>
              <div className={`text-[10px] truncate ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                Apni problem ya Order ID bolein
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={cancelRecording}
            className={`min-h-[44px] px-3 py-2 rounded-2xl font-bold text-xs flex items-center space-x-1 cursor-pointer transition-colors ${
              isDarkMode ? 'bg-[#272B33] hover:bg-gray-700 text-gray-300' : 'bg-gray-200 hover:bg-gray-300 text-gray-700'
            }`}
            title="Cancel Recording"
          >
            <Trash2 className="w-4 h-4" />
            <span className="hidden sm:inline">Cancel</span>
          </button>

          <button
            type="button"
            onClick={stopAndSendRecording}
            className="min-h-[44px] px-4 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs sm:text-sm shadow-md flex items-center space-x-1.5 cursor-pointer active:scale-95 transition-transform shrink-0"
            title="Stop & Send Voice"
          >
            <Send className="w-4 h-4" />
            <span>Send Voice</span>
          </button>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className={`p-2.5 sm:p-3 border-t ${isDarkMode ? 'bg-[#15181E] border-[#272B33]' : 'bg-white border-gray-200'} flex items-center gap-1.5 sm:gap-2`}
        >
          {/* Left Red Paperclip Button */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={loading || voiceProcessing}
            className="min-h-[44px] min-w-[44px] p-2.5 rounded-2xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white shadow-md transition-all active:scale-95 cursor-pointer flex-shrink-0 flex items-center justify-center"
            title="Attach file / screenshot"
          >
            <Paperclip className="w-5 h-5" />
          </button>

          {/* Main Text Input */}
          <input
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            placeholder="Problem likhein ya Mic dabakar bolein..."
            disabled={loading || voiceProcessing}
            className={`flex-1 min-w-0 min-h-[44px] px-3.5 py-2.5 rounded-2xl text-base sm:text-sm font-semibold focus:outline-none transition-all ${
              isDarkMode
                ? 'bg-[#191C22] border border-[#272B33] focus:border-red-500 text-white placeholder-gray-500'
                : 'bg-gray-100 border border-gray-200 focus:border-red-500 text-gray-900 placeholder-gray-400'
            }`}
          />

          {/* Voice Mic Button */}
          <button
            type="button"
            onClick={startVoiceRecording}
            disabled={loading || voiceProcessing}
            className={`min-h-[44px] min-w-[44px] p-2.5 rounded-2xl shadow-md transition-all active:scale-95 cursor-pointer flex-shrink-0 flex items-center justify-center ${
              voiceProcessing
                ? 'bg-amber-600 text-white'
                : 'bg-gradient-to-br from-rose-600 to-red-700 hover:from-rose-500 hover:to-red-600 text-white'
            } disabled:opacity-50`}
            title="Bolkar Problem Poochein (Speak Question)"
          >
            {voiceProcessing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Mic className="w-5 h-5" />}
          </button>

          {/* Right Red Send Button */}
          <button
            type="submit"
            disabled={(!inputMessage.trim() && !attachedFile) || loading || voiceProcessing}
            className="px-3.5 sm:px-5 py-2.5 min-h-[44px] rounded-2xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-extrabold text-xs sm:text-sm shadow-md transition-all active:scale-95 cursor-pointer flex-shrink-0"
            title="Send message"
          >
            Send
          </button>
        </form>
      )}
    </div>
  );

  if (isEmbedded) {
    return <div className="w-full h-[min(620px,calc(100dvh-10rem))] sm:h-[650px] max-w-4xl mx-auto">{chatContent}</div>;
  }

  return (
    <>
      {/* Floating Bottom-Right Launcher Bubble */}
      <div className="fixed bottom-20 md:bottom-6 right-3 sm:right-6 z-40">
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, scale: 0.85, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.85, y: 30 }}
              transition={{ duration: 0.2 }}
              className={`fixed ${
                isExpanded
                  ? 'inset-2 sm:inset-8 max-h-[100dvh] z-50'
                  : 'bottom-20 md:bottom-6 inset-x-3 sm:inset-x-auto sm:right-6 w-auto sm:w-[420px] h-[min(560px,calc(100dvh-7.5rem))]'
              }`}
            >
              {chatContent}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Floating Bubble Button */}
        {!isOpen && (
          <div className={`${hasNewMessageBounce ? 'ai-launcher-bounce' : 'ai-launcher-floating'}`}>
            <motion.button
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.94 }}
              onClick={() => setIsOpen(true)}
              aria-label="Open YouthSMM Voice AI Assistant"
              title="YouthSMM Voice AI Assistant"
              className="group relative w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-rose-50 dark:bg-rose-950/40 p-0.5 shadow-2xl shadow-red-500/30 hover:shadow-red-500/50 transition-all flex items-center justify-center cursor-pointer border-2 border-white/80 dark:border-white/30 hover:border-red-400 select-none focus:outline-none"
            >
              <div className="hidden sm:block absolute inset-0 rounded-full bg-rose-400/20 animate-ping pointer-events-none" />

              <div className="relative w-full h-full rounded-full overflow-visible flex items-center justify-center">
                <CuteBoyAiAvatar size="100%" showOnlineDot={true} />
              </div>

              <div className="absolute right-full mr-3 px-3 py-1.5 rounded-xl bg-gray-900/95 backdrop-blur-xs text-white text-xs font-bold whitespace-nowrap shadow-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none border border-white/10 hidden sm:flex items-center space-x-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Voice AI Support</span>
              </div>
            </motion.button>
          </div>
        )}
      </div>
    </>
  );
};

// Sub-component to format bold markdown, links and code blocks cleanly
const FormattedLine: React.FC<{ line: string }> = ({ line }) => {
  const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g);

  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={i} className="font-extrabold text-red-500">{part.slice(2, -2)}</strong>;
        }
        if (part.startsWith('`') && part.endsWith('`')) {
          return (
            <code key={i} className="px-1.5 py-0.5 rounded bg-black/20 font-mono text-[11px] font-bold text-red-400">
              {part.slice(1, -1)}
            </code>
          );
        }
        const linkMatch = part.match(/\[([^\]]+)\]\(([^)]+)\)/);
        if (linkMatch) {
          return (
            <a
              key={i}
              href={linkMatch[2]}
              target="_blank"
              rel="noreferrer"
              className="text-red-500 font-bold hover:underline inline-flex items-center space-x-0.5"
            >
              <span>{linkMatch[1]}</span>
              <ExternalLink className="w-3 h-3 ml-0.5 inline" />
            </a>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
};
