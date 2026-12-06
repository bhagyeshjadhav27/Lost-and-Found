import React, { useEffect, useRef, useState } from 'react';
import {
  Loader2,
  MessageSquare,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { ChatMessageInput, askCampusAssistantApi } from '../lib/aiClient';

const STARTER_PROMPTS = [
  'Are there any found phones or laptops?',
  'How do I report a lost item?',
  'How does the claiming process work?',
  'Show recently reported items near From Where It Lost',
];

const INITIAL_MESSAGE: ChatMessageInput = {
  role: 'assistant',
  text: 'Hello! I am Campus Assistant. Ask me to search active lost or found reports, explain how to file a report, or walk through campus desk claim verification.',
};

export const CampusAssistant: React.FC = () => {
  const { items } = usePortal();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessageInput[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, open, busy]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || busy) return;

    const nextMessages: ChatMessageInput[] = [
      ...messages,
      { role: 'user', text: trimmed },
    ];
    setMessages(nextMessages);
    setInput('');
    setError(null);
    setBusy(true);

    try {
      // Exclude the initial greeting so conversation starts cleanly on user turns
      const conversationPayload = nextMessages.slice(1);
      const reply = await askCampusAssistantApi(conversationPayload, items);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text:
            reply.trim() ||
            'I could not generate a response right now. Please try rephrasing your question.',
        },
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Campus Assistant is unavailable right now.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleReset = () => {
    setMessages([INITIAL_MESSAGE]);
    setError(null);
  };

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Campus Assistant chat"
          className="fixed bottom-4 right-4 z-40 inline-flex h-11 items-center gap-2 rounded-xl border border-[#C4C6CF]/80 dark:border-[#2C384F] bg-[#00183A] dark:bg-[#B0C7F7] px-4 text-sm font-semibold text-[#FFFFFF] dark:text-[#173057] shadow-lg hover:bg-[#132D54] dark:hover:bg-[#D3E4FF] transition-colors"
        >
          <MessageSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="whitespace-nowrap">Campus Assistant</span>
        </button>
      )}

      {open && (
        <section
          role="dialog"
          aria-label="Campus Assistant Chat"
          className="fixed bottom-4 right-4 z-50 flex w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-xl border border-[#C4C6CF] dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] shadow-2xl"
          style={{ maxHeight: 'min(78vh, 580px)' }}
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[#C4C6CF]/60 dark:border-[#2C384F] bg-[#00183A] dark:bg-[#1C2434] px-4 py-3 text-[#FFFFFF] dark:text-[#E3E2E6]">
            <div className="flex items-center gap-2">
              <Sparkles
                className="h-4 w-4 text-[#A2C9FF] dark:text-[#B0C7F7]"
                aria-hidden="true"
              />
              <div>
                <h2 className="font-display text-sm font-bold leading-tight">
                  Campus Assistant
                </h2>
                <p className="text-[11px] text-[#C4C6CF] dark:text-[#94ACDA]">
                  Grounded in active campus lost &amp; found records
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleReset}
                title="Start new conversation"
                aria-label="Reset chat"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#C4C6CF] hover:bg-white/10 hover:text-white transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Campus Assistant"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#C4C6CF] hover:bg-white/10 hover:text-white transition-colors"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-[#F5F7FB] dark:bg-[#0F141D]"
          >
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${
                  msg.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#00183A] dark:bg-[#B0C7F7] text-[#FFFFFF] dark:text-[#173057] font-medium'
                      : 'border border-[#C4C6CF]/70 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] text-[#1B1B1E] dark:text-[#E3E2E6]'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {busy && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-xl border border-[#C4C6CF]/70 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] px-3.5 py-2 text-xs text-[#44474E] dark:text-[#C4C6CF]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1960A3] dark:text-[#B0C7F7]" />
                  <span>Checking campus directory...</span>
                </div>
              </div>
            )}

            {messages.length === 1 && (
              <div className="pt-1 space-y-1.5">
                <p className="text-[11px] font-semibold text-[#44474E] dark:text-[#94ACDA]">
                  Quick questions
                </p>
                <div className="grid grid-cols-1 gap-1.5">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void sendMessage(prompt)}
                      className="text-left rounded-lg border border-[#C4C6CF]/80 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] px-3 py-2 text-xs text-[#1960A3] dark:text-[#B0C7F7] hover:bg-[#E8EEF7] dark:hover:bg-[#1C2434] transition-colors"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="border-t border-[#BA1A1A]/30 bg-[#FFDAD6]/40 dark:bg-[#93000A]/30 px-4 py-2 text-xs text-[#93000A] dark:text-[#FFB4AB]">
              {error}
            </div>
          )}

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-[#C4C6CF]/60 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about lost items, found items, or claiming..."
              aria-label="Ask Campus Assistant"
              disabled={busy}
              className="flex-1 rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D] px-3 py-2 text-xs text-[#1B1B1E] dark:text-[#E3E2E6] placeholder-[#74777F] dark:placeholder-[#8E9099] focus:border-[#1960A3] dark:focus:border-[#B0C7F7] focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Send message"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#00183A] dark:bg-[#B0C7F7] text-[#FFFFFF] dark:text-[#173057] hover:bg-[#132D54] dark:hover:bg-[#D3E4FF] disabled:opacity-40 transition-colors"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </form>
        </section>
      )}
    </>
  );
};
