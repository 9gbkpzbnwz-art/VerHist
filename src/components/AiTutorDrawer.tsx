import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, MessageSquare, Send, Sparkles, Trash2, X } from 'lucide-react';
import type { AiChatContext, ChatMessage } from '../types';

interface AiTutorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  context?: AiChatContext;
  pendingPrompt: string | null;
  onClearPendingPrompt: () => void;
}

const QUICK_CHIPS = [
  'Дай іншу асоціацію для запам’ятовування',
  'Поясни простими словами для НМТ',
  'Які типові пастки трапляються в тестах?',
];

export const AiTutorDrawer: React.FC<AiTutorDrawerProps> = ({
  isOpen,
  onClose,
  context,
  pendingPrompt,
  onClearPendingPrompt,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const lastHandledPromptRef = useRef<string | null>(null);

  const sendMessage = useCallback(
    async (rawText: string, overrideContext?: AiChatContext) => {
      const text = rawText.trim();
      if (!text || isLoading) return;

      setErrorText(null);
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text,
        timestamp: new Date().toISOString(),
      };

      const historySnapshot = [...messages];
      setMessages((prev) => [...prev, userMsg]);
      setIsLoading(true);

      try {
        const res = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: text,
            history: historySnapshot.map((m) => ({ role: m.role, text: m.text })),
            context: overrideContext ?? context,
          }),
        });

        const data = (await res.json().catch(() => ({}))) as {
          reply?: string;
          error?: string;
        };

        if (!res.ok || !data.reply) {
          throw new Error(
            data.error || 'Не вдалося зв’язатися з ШІ-репетитором. Спробуйте ще раз.',
          );
        }

        const aiMsg: ChatMessage = {
          id: `m-${Date.now()}`,
          role: 'model',
          text: data.reply,
          timestamp: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, aiMsg]);
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Сталася помилка під час запиту до ШІ.';
        setErrorText(msg);
      } finally {
        setIsLoading(false);
      }
    },
    [context, isLoading, messages],
  );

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
  }, [messages, isLoading, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isLoading) return;
    const text = inputValue;
    setInputValue('');
    void sendMessage(text);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#08111d]/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-tutor-title"
    >
      <div className="w-full max-w-lg h-full bg-[#fffdf8] dark:bg-[#101b2d] border-l border-[#e9e1d3] dark:border-[#2a3b58] flex flex-col shadow-2xl">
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
                Запитати ШІ
              </h2>
              <p className="text-xs text-[#d6ad62] truncate">
                Наставник із підготовки до НМТ · Gemini
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  setErrorText(null);
                }}
                title="Очистити діалог"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#dce2eb] hover:bg-white/10"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрити вікно ШІ"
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
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#f7f1e5]/45 dark:bg-[#0c1422]">
          {messages.length === 0 ? (
            <div className="space-y-4 py-3">
              <div className="rounded-2xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-5 space-y-2 vh-shadow">
                <p className="font-display text-base font-bold text-[#101b2d] dark:text-[#fffdf8]">
                  Поставте будь-яке запитання з історії України
                </p>
                <p className="text-sm text-[#526075] dark:text-[#b4bfd0] leading-relaxed">
                  Можете уточнити складну тему, попросити пояснення терміна, порівняння універсалів чи додаткову асоціацію до дати для НМТ.
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#82632c] dark:text-[#d6ad62]">
                  Швидкі підказки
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
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#101b2d] text-white border border-[#d6ad62]/40'
                      : 'border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] text-[#243044] dark:text-[#efe7d8]'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))
          )}

          {isLoading && (
            <div className="flex justify-start">
              <div className="rounded-2xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] px-4 py-3 inline-flex items-center gap-2 text-sm text-[#526075] dark:text-[#b4bfd0]">
                <Loader2 className="w-4 h-4 animate-spin text-[#b68a42] dark:text-[#d6ad62]" />
                <span>ШІ готує відповідь...</span>
              </div>
            </div>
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
                  disabled={isLoading}
                  onClick={() => void sendMessage(chip)}
                  className="px-2.5 py-1.5 rounded-lg border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/70 dark:bg-[#162338] text-xs text-[#243044] dark:text-[#dce2eb] hover:border-[#d6ad62] whitespace-nowrap shrink-0"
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
              placeholder="Напишіть запитання з історії або дату..."
              disabled={isLoading}
              className="flex-1 min-w-0 h-11 px-3.5 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/50 dark:bg-[#0c1422] text-sm text-[#243044] dark:text-[#efe7d8] placeholder:text-[#718096] focus:outline-none focus:ring-2 focus:ring-[#d6ad62]"
            />
            <button
              type="submit"
              disabled={isLoading || !inputValue.trim()}
              aria-label="Надіслати"
              className="h-11 px-4 rounded-xl bg-[#d6ad62] text-[#101b2d] text-sm font-bold hover:brightness-105 disabled:opacity-50 transition-all inline-flex items-center justify-center shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
