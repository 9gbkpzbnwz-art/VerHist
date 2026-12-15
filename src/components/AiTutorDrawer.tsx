import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Loader2,
  MessageSquare,
  Send,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { AiChatContext, ChatMessage } from '../types';

interface AiTutorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  context?: AiChatContext;
  pendingPrompt: string | null;
  onClearPendingPrompt: () => void;
}

const CHAT_STORAGE_KEY = 'verhist_gemini_bot_history_v1';

const QUICK_CHIPS = [
  'Дай 2 тренувальні питання для НМТ',
  'Придумай асоціацію для запам’ятовування',
  'Поясни простими словами ключові пастки',
  'Підкажи стратегію вибору спеціальності й вишу',
];

function loadSavedMessages(): ChatMessage[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (m): m is ChatMessage =>
          Boolean(m) &&
          typeof m === 'object' &&
          typeof (m as ChatMessage).id === 'string' &&
          ((m as ChatMessage).role === 'user' || (m as ChatMessage).role === 'model') &&
          typeof (m as ChatMessage).text === 'string',
      )
      .slice(-30);
  } catch {
    return [];
  }
}

function renderInlineBold(line: string): React.ReactNode[] {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-[#101b2d] dark:text-[#fffdf8]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

const FormattedBotMessage: React.FC<{ text: string }> = ({ text }) => {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5">
      {lines.map((rawLine, idx) => {
        const trimmed = rawLine.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1" />;
        }
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ') || trimmed.startsWith('• ')) {
          const content = trimmed.slice(2);
          return (
            <div key={idx} className="flex items-start gap-2">
              <span className="text-[#b68a42] dark:text-[#d6ad62] font-bold mt-0.5">•</span>
              <span className="flex-1">{renderInlineBold(content)}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineBold(rawLine)}</p>;
      })}
    </div>
  );
};

export const AiTutorDrawer: React.FC<AiTutorDrawerProps> = ({
  isOpen,
  onClose,
  context,
  pendingPrompt,
  onClearPendingPrompt,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadSavedMessages());
  const [inputValue, setInputValue] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [loadingSpeechId, setLoadingSpeechId] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const lastHandledPromptRef = useRef<string | null>(null);
  const streamAbortRef = useRef<AbortController | null>(null);
  const messagesRef = useRef<ChatMessage[]>(messages);
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const ttsBlobUrlRef = useRef<string | null>(null);

  useEffect(() => {
    messagesRef.current = messages;
    try {
      window.localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-30)));
    } catch {
      // Ignore storage quota issues
    }
  }, [messages]);

  const stopBotAudio = useCallback(() => {
    if (ttsAudioRef.current) {
      ttsAudioRef.current.pause();
      ttsAudioRef.current = null;
    }
    if (ttsBlobUrlRef.current) {
      URL.revokeObjectURL(ttsBlobUrlRef.current);
      ttsBlobUrlRef.current = null;
    }
    setSpeakingMsgId(null);
    setLoadingSpeechId(null);
  }, []);

  useEffect(() => {
    return () => {
      streamAbortRef.current?.abort();
      stopBotAudio();
    };
  }, [stopBotAudio]);

  const handleStopStreaming = useCallback(() => {
    streamAbortRef.current?.abort();
    streamAbortRef.current = null;
    setIsStreaming(false);
  }, []);

  const sendMessage = useCallback(
    async (rawText: string, overrideContext?: AiChatContext) => {
      const text = rawText.trim();
      if (!text || isStreaming) return;

      setErrorText(null);
      stopBotAudio();

      const now = Date.now();
      const userMsg: ChatMessage = {
        id: `u-${now}`,
        role: 'user',
        text,
        timestamp: new Date().toISOString(),
      };
      const botMsgId = `m-${now + 1}`;
      const placeholderBotMsg: ChatMessage = {
        id: botMsgId,
        role: 'model',
        text: '',
        timestamp: new Date().toISOString(),
      };

      const historySnapshot = messagesRef.current.filter((m) => m.text.trim().length > 0);
      setMessages((prev) => [...prev, userMsg, placeholderBotMsg]);
      setIsStreaming(true);

      const controller = new AbortController();
      streamAbortRef.current = controller;

      try {
        const requestBody = JSON.stringify({
          message: text,
          history: historySnapshot.slice(-10).map((m) => ({ role: m.role, text: m.text })),
          context: overrideContext ?? context,
        });

        let accumulated = '';
        let streamError: unknown = null;

        try {
          const res = await fetch('/api/ai/chat/stream', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: requestBody,
          });

          if (!res.ok) {
            const payload = (await res.json().catch(() => null)) as { error?: string } | null;
            throw new Error(
              payload?.error || 'Не вдалося зв’язатися з Gemini ботом. Спробуйте ще раз.',
            );
          }

          if (!res.body) {
            throw new Error('Сервер не відкрив потік відповіді Gemini.');
          }

          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() ?? '';

            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed.startsWith('data:')) continue;
              const jsonStr = trimmed.slice(5).trim();
              if (!jsonStr) continue;

              try {
                const event = JSON.parse(jsonStr) as {
                  delta?: string;
                  done?: boolean;
                  error?: string;
                };

                if (event.error) {
                  throw new Error(event.error);
                }

                if (event.delta) {
                  accumulated += event.delta;
                  setMessages((prev) =>
                    prev.map((m) => (m.id === botMsgId ? { ...m, text: accumulated } : m)),
                  );
                }
              } catch (parseOrApiErr) {
                if (parseOrApiErr instanceof SyntaxError) {
                  continue;
                }
                throw parseOrApiErr;
              }
            }
          }
        } catch (err) {
          if ((err as { name?: string })?.name === 'AbortError') {
            throw err;
          }
          streamError = err;
        }

        // Fallback to standard JSON endpoint if SSE stream returned empty or failed without emitting text
        if (!accumulated.trim()) {
          const fallbackRes = await fetch('/api/ai/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: requestBody,
          });

          const fallbackPayload = (await fallbackRes.json().catch(() => null)) as {
            reply?: string;
            error?: string;
          } | null;

          if (!fallbackRes.ok || !fallbackPayload?.reply?.trim()) {
            throw new Error(
              fallbackPayload?.error ||
                (streamError instanceof Error ? streamError.message : '') ||
                'Gemini бот не повернув текст відповіді. Спробуйте уточнити запитання.',
            );
          }

          setMessages((prev) =>
            prev.map((m) => (m.id === botMsgId ? { ...m, text: fallbackPayload.reply! } : m)),
          );
        }
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === 'AbortError') {
          // Keep partial text if already streamed, otherwise clean empty placeholder
          setMessages((prev) =>
            prev.filter((m) => !(m.id === botMsgId && m.text.trim().length === 0)),
          );
          return;
        }
        setMessages((prev) =>
          prev.filter((m) => !(m.id === botMsgId && m.text.trim().length === 0)),
        );
        setErrorText(
          err instanceof Error
            ? err.message
            : 'Сталася помилка під час запиту до Gemini бота.',
        );
      } finally {
        if (streamAbortRef.current === controller) {
          streamAbortRef.current = null;
        }
        setIsStreaming(false);
      }
    },
    [context, isStreaming, stopBotAudio],
  );

  const handleToggleSpeakMessage = async (msg: ChatMessage) => {
    if (speakingMsgId === msg.id) {
      stopBotAudio();
      return;
    }

    stopBotAudio();
    setErrorText(null);
    setLoadingSpeechId(msg.id);

    try {
      const cleanText = msg.text.replace(/\*\*/g, '').slice(0, 4000);
      const res = await fetch('/api/ai/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: cleanText,
          voiceName: 'Kore',
        }),
      });

      if (!res.ok) {
        const errPayload = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(errPayload?.error || 'Не вдалося озвучити відповідь Gemini бота.');
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      ttsBlobUrlRef.current = url;
      ttsAudioRef.current = audio;

      audio.onended = () => {
        stopBotAudio();
      };
      audio.onerror = () => {
        stopBotAudio();
      };

      setSpeakingMsgId(msg.id);
      setLoadingSpeechId(null);
      await audio.play();
    } catch (err: unknown) {
      stopBotAudio();
      setErrorText(
        err instanceof Error ? err.message : 'Помилка озвучення відповіді.',
      );
    }
  };

  useEffect(() => {
    if (isOpen && pendingPrompt && pendingPrompt !== lastHandledPromptRef.current) {
      lastHandledPromptRef.current = pendingPrompt;
      onClearPendingPrompt();
      void sendMessage(pendingPrompt, context);
    }
  }, [isOpen, pendingPrompt, context, onClearPendingPrompt, sendMessage]);

  useEffect(() => {
    if (!pendingPrompt) {
      lastHandledPromptRef.current = null;
    }
  }, [pendingPrompt]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isStreaming, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isStreaming) return;
    const text = inputValue;
    setInputValue('');
    void sendMessage(text);
  };

  if (!isOpen) return null;

  return (
    <div
      className="vh-backdrop-fade fixed inset-0 z-50 flex justify-end bg-[#08111d]/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-tutor-title"
    >
      <div className="vh-drawer-right w-full max-w-lg h-full bg-[#fffdf8] dark:bg-[#101b2d] border-l border-[#e9e1d3] dark:border-[#2a3b58] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 bg-[#101b2d] text-white border-b border-[#d6ad62]/25 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#d6ad62] text-[#101b2d] flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="ai-tutor-title"
                className="font-display text-lg font-bold text-white truncate"
              >
                VerHist Gemini Бот
              </h2>
              <p className="text-xs text-[#d6ad62] truncate">
                Наставник із НМТ, профорієнтації та вступу
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  handleStopStreaming();
                  stopBotAudio();
                  setMessages([]);
                  setErrorText(null);
                  window.localStorage.removeItem(CHAT_STORAGE_KEY);
                }}
                title="Очистити діалог"
                aria-label="Очистити діалог"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#dce2eb] hover:bg-white/10"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрити вікно Gemini бота"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#dce2eb] hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Context Banner */}
        {(context?.topicTitle || context?.date) && (
          <div className="px-5 py-2.5 bg-[#f4ecd9] dark:bg-[#182840] border-b border-[#e9e1d3] dark:border-[#2a3b58] text-xs font-medium text-[#101b2d] dark:text-[#e4c783] flex items-center gap-2">
            <MessageSquare className="w-3.5 h-3.5 shrink-0 text-[#82632c] dark:text-[#d6ad62]" />
            <span className="truncate">
              Контекст:{' '}
              {context.date ? `${context.date} — ${context.event ?? ''}` : context.topicTitle}
            </span>
          </div>
        )}

        {/* Messages Thread */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#f7f1e5]/45 dark:bg-[#0c1422]"
        >
          {messages.length === 0 ? (
            <div className="space-y-4 py-3">
              <div className="rounded-2xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-5 space-y-2 vh-shadow">
                <p className="font-display text-base font-bold text-[#101b2d] dark:text-[#fffdf8]">
                  Привіт! Я твій Gemini бот у VerHist
                </p>
                <p className="text-sm text-[#526075] dark:text-[#b4bfd0] leading-relaxed">
                  Запитуй про будь-яку з 32 тем історії України, проси мнемоніки для дат, міні-тести, поради щодо вибору вишу чи підтримку перед НМТ.
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#82632c] dark:text-[#d6ad62]">
                  Швидкі запити
                </p>
                <div className="flex flex-col gap-2">
                  {QUICK_CHIPS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => void sendMessage(chip)}
                      className="text-left px-4 py-3 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] text-sm text-[#243044] dark:text-[#efe7d8] hover:border-[#d6ad62] transition-colors min-h-[44px]"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isModel = msg.role === 'model';
              const isEmptyStreamingBubble = isModel && msg.text.length === 0 && isStreaming;
              const isSpeaking = speakingMsgId === msg.id;
              const isLoadingVoice = loadingSpeechId === msg.id;

              return (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[#101b2d] text-white border border-[#d6ad62]/40 whitespace-pre-wrap'
                        : 'border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] text-[#243044] dark:text-[#efe7d8]'
                    }`}
                  >
                    {isEmptyStreamingBubble ? (
                      <div className="inline-flex items-center gap-2 text-[#526075] dark:text-[#b4bfd0]">
                        <Loader2 className="w-4 h-4 animate-spin text-[#b68a42] dark:text-[#d6ad62]" />
                        <span>Gemini формує відповідь...</span>
                      </div>
                    ) : isModel ? (
                      <div className="space-y-2.5">
                        <FormattedBotMessage text={msg.text} />

                        {(!isStreaming || msg.id !== messages[messages.length - 1]?.id) && (
                          <div className="pt-1.5 border-t border-[#e9e1d3]/70 dark:border-[#2a3b58] flex items-center justify-end">
                            <button
                              type="button"
                              onClick={() => void handleToggleSpeakMessage(msg)}
                              disabled={isLoadingVoice}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#82632c] dark:text-[#d6ad62] hover:underline min-h-[30px]"
                            >
                              {isLoadingVoice ? (
                                <>
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  <span>Озвучуємо...</span>
                                </>
                              ) : isSpeaking ? (
                                <>
                                  <VolumeX className="w-3.5 h-3.5" />
                                  <span>Зупинити</span>
                                </>
                              ) : (
                                <>
                                  <Volume2 className="w-3.5 h-3.5" />
                                  <span>Озвучити</span>
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      msg.text
                    )}
                  </div>
                </div>
              );
            })
          )}

          {errorText && (
            <div className="rounded-xl border border-[#b85c52]/50 bg-[#b85c52]/10 p-3.5 text-sm text-[#9c3e35] dark:text-[#f2a8a0]">
              {errorText}
            </div>
          )}
        </div>

        {/* Input Form */}
        <form
          onSubmit={handleSubmit}
          className="p-4 border-t border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#101b2d] pb-safe"
        >
          {messages.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-2.5">
              {QUICK_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={isStreaming}
                  onClick={() => void sendMessage(chip)}
                  className="px-2.5 py-1.5 rounded-lg border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/70 dark:bg-[#162338] text-xs text-[#243044] dark:text-[#dce2eb] hover:border-[#d6ad62] disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  {chip}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Напишіть запитання Gemini боту..."
              disabled={isStreaming}
              className="flex-1 min-w-0 h-11 px-3.5 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/50 dark:bg-[#0c1422] text-sm text-[#243044] dark:text-[#efe7d8] placeholder:text-[#718096] focus:outline-none focus:ring-2 focus:ring-[#d6ad62]"
            />
            {isStreaming ? (
              <button
                type="button"
                onClick={handleStopStreaming}
                aria-label="Зупинити генерацію"
                title="Зупинити"
                className="h-11 px-4 rounded-xl bg-[#9e3b33] text-white text-sm font-bold hover:brightness-110 transition-all inline-flex items-center justify-center shrink-0"
              >
                <Square className="w-4 h-4 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!inputValue.trim()}
                aria-label="Надіслати"
                className="h-11 px-4 rounded-xl bg-[#d6ad62] text-[#101b2d] text-sm font-bold hover:brightness-105 disabled:opacity-50 transition-all inline-flex items-center justify-center shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
