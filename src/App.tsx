import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  Send,
  Sparkles,
  StopCircle,
  Trash2,
  RefreshCw,
  MessageSquare,
  ChevronDown,
  Zap,
} from 'lucide-react';
import { Sidebar } from './components/Sidebar';
import { ChatMessage } from './components/ChatMessage';
import { SettingsModal } from './components/SettingsModal';
import { storage, appStorage, uid } from './services/storage';
import { streamGenerateContent } from './services/gemini';
import type { Conversation, Message, GeminiSettings } from './types';
import { DEFAULT_SETTINGS } from './types';

const SUGGESTIONS = [
  { icon: '💡', title: 'Explain a concept', prompt: 'Explain quantum entanglement in simple terms.', gradient: 'from-violet-500 to-fuchsia-500' },
  { icon: '✍️', title: 'Help me write', prompt: 'Write a professional email declining a job offer politely.', gradient: 'from-pink-500 to-rose-500' },
  { icon: '🧑‍💻', title: 'Code with me', prompt: 'Write a debounce function in TypeScript with types and example.', gradient: 'from-cyan-500 to-blue-500' },
  { icon: '🧠', title: 'Brainstorm', prompt: 'Give me 10 weekend project ideas using a free public API.', gradient: 'from-amber-500 to-orange-500' },
];

const AuroraBackground: React.FC = () => (
  <>
    <div className="aurora-bg" aria-hidden="true" />
    <div className="aurora-bg" aria-hidden="true">
      <div className="orb orb-1" />
      <div className="orb orb-2" />
      <div className="orb orb-3" />
      <div className="orb orb-4" />
    </div>
    <div className="grid-overlay" aria-hidden="true" />
  </>
);

const App: React.FC = () => {
  const [settings, setSettings] = useState<GeminiSettings>(() => {
    const saved = appStorage.getSettings<Partial<GeminiSettings>>('gemini', {});
    return { ...DEFAULT_SETTINGS, ...saved };
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => appStorage.getTheme());

  const [conversations, setConversations] = useState<Conversation[]>(() => storage.listConversations());
  const [activeId, setActiveId] = useState<string | null>(() => {
    const all = storage.listConversations();
    return all[0]?.id ?? null;
  });
  const [searchQuery, setSearchQuery] = useState('');

  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    appStorage.setSettings('gemini', settings);
  }, [settings]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    appStorage.setTheme(theme);
  }, [theme]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  });

  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 220) + 'px';
  }, [input]);

  const filteredConversations = useMemo(() => {
    if (!searchQuery.trim()) return conversations;
    const q = searchQuery.toLowerCase();
    return conversations.filter((c) => {
      if (c.title.toLowerCase().includes(q)) return true;
      return c.messages.some((m) => m.content.toLowerCase().includes(q));
    });
  }, [conversations, searchQuery]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? null,
    [conversations, activeId],
  );

  const refreshConversations = useCallback(() => {
    setConversations(storage.listConversations());
  }, []);

  const handleNew = () => {
    if (isStreaming) return;
    const conv = storage.createConversation();
    refreshConversations();
    setActiveId(conv.id);
    setErrorMsg(null);
  };

  const handleSelect = (id: string) => {
    if (isStreaming) return;
    setActiveId(id);
    setErrorMsg(null);
  };

  const handleDelete = (id: string) => {
    storage.deleteConversation(id);
    refreshConversations();
    if (activeId === id) {
      const remaining = storage.listConversations();
      setActiveId(remaining[0]?.id ?? null);
    }
  };

  const handleClearAll = () => {
    if (!confirm('Delete all conversations? This cannot be undone.')) return;
    storage.clearAll();
    refreshConversations();
    setActiveId(null);
  };

  const ensureActiveConversation = (): Conversation => {
    let conv = activeConversation;
    if (!conv) {
      conv = storage.createConversation();
      setActiveId(conv.id);
    }
    return conv;
  };

  const stopStreaming = () => {
    abortRef.current?.abort();
  };

  const handleSend = async () => {
    const text = input.trim();
    if (!text || isStreaming) return;
    if (!settings.apiKey) {
      setSettingsOpen(true);
      return;
    }
    setErrorMsg(null);
    const conv = ensureActiveConversation();

    const userResult = storage.appendMessage(conv.id, { role: 'user', content: text });
    if (!userResult) return;
    setInput('');
    refreshConversations();

    const placeholderId = uid('msg');
    const placeholder: Message = {
      id: placeholderId,
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
    };
    const updated: Conversation = {
      ...userResult.conversation,
      messages: [...userResult.conversation.messages, placeholder],
      updatedAt: Date.now(),
    };
    setConversations((prev) => {
      const others = prev.filter((c) => c.id !== updated.id);
      return [updated, ...others].sort((a, b) => b.updatedAt - a.updatedAt);
    });
    setStreamingId(placeholderId);
    setIsStreaming(true);

    const historyMsgs = userResult.conversation.messages.slice(-20);
    const controller = new AbortController();
    abortRef.current = controller;

    let accumulated = '';
    try {
      await streamGenerateContent(
        settings,
        historyMsgs,
        text,
        {
          onToken: (chunk) => {
            accumulated += chunk;
            setConversations((prev) =>
              prev.map((c) => {
                if (c.id !== updated.id) return c;
                return {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === placeholderId ? { ...m, content: accumulated } : m,
                  ),
                  updatedAt: Date.now(),
                };
              }),
            );
          },
          onDone: (full) => {
            const finalText = full.trim() || '(No response)';
            storage.appendMessage(updated.id, { role: 'assistant', content: finalText });
            refreshConversations();
            setIsStreaming(false);
            setStreamingId(null);
          },
          onError: (err) => {
            const errText = `⚠️ ${err.message}`;
            storage.appendMessage(updated.id, { role: 'assistant', content: errText });
            setErrorMsg(err.message);
            refreshConversations();
            setIsStreaming(false);
            setStreamingId(null);
          },
        },
        controller.signal,
      );
    } catch (err: any) {
      const errText = `⚠️ ${err?.message ?? 'Unknown error'}`;
      storage.appendMessage(updated.id, { role: 'assistant', content: errText });
      setErrorMsg(err?.message ?? 'Unknown error');
      refreshConversations();
      setIsStreaming(false);
      setStreamingId(null);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleSend();
    }
  };

  const totalMessages = conversations.reduce((acc, c) => acc + c.messages.length, 0);

  return (
    <div className="relative min-h-screen w-screen overflow-hidden bg-gradient-to-br from-slate-50 via-indigo-50/40 to-pink-50/40 dark:from-gray-950 dark:via-slate-950 dark:to-gray-950 text-gray-900 dark:text-gray-100">
      <AuroraBackground />

      <div className="relative z-10 flex h-screen w-screen overflow-hidden">
        <Sidebar
          conversations={filteredConversations}
          activeId={activeId}
          onSelect={handleSelect}
          onNew={handleNew}
          onDelete={handleDelete}
          onOpenSettings={() => setSettingsOpen(true)}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          hasApiKey={!!settings.apiKey}
        />

        <main className="flex-1 flex flex-col h-full md:pt-0 pt-14 overflow-hidden">
          {/* Top bar */}
          <header className="flex items-center justify-between px-4 md:px-6 py-3 border-b border-white/40 dark:border-white/5 glass">
            <div className="flex items-center gap-3 min-w-0">
              <div className="md:hidden w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 flex items-center justify-center text-white brand-glow">
                <Sparkles size={18} />
              </div>
              <div className="min-w-0">
                <h2 className="font-bold text-gray-900 dark:text-white truncate flex items-center gap-2">
                  {activeConversation?.title ?? 'New conversation'}
                </h2>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                  <Zap size={10} className="text-amber-500" />
                  {conversations.length} chat{conversations.length !== 1 ? 's' : ''} · {totalMessages} messages · <span className="text-gradient font-semibold">{settings.model}</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={refreshConversations}
                className="p-2 rounded-xl hover:bg-white/60 dark:hover:bg-white/5 text-gray-600 dark:text-gray-300 transition"
                title="Refresh"
                aria-label="Refresh"
              >
                <RefreshCw size={16} />
              </button>
              <button
                onClick={handleClearAll}
                className="p-2 rounded-xl hover:bg-red-500/10 text-gray-600 hover:text-red-500 dark:text-gray-300 transition"
                title="Clear all"
                aria-label="Clear all conversations"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </header>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto">
            <div className="max-w-3xl mx-auto px-4 md:px-6 py-8">
              {!activeConversation || activeConversation.messages.length === 0 ? (
                <EmptyState
                  onPick={(p) => {
                    setInput(p);
                    setTimeout(() => textareaRef.current?.focus(), 50);
                  }}
                  hasApiKey={!!settings.apiKey}
                  onOpenSettings={() => setSettingsOpen(true)}
                />
              ) : (
                <div className="space-y-6">
                  {activeConversation.messages.map((m) => (
                    <div key={m.id} className="fade-in-up">
                      <ChatMessage
                        message={m}
                        isStreaming={isStreaming && streamingId === m.id}
                      />
                    </div>
                  ))}
                  {errorMsg && (
                    <div className="text-xs text-center text-red-500 mt-2">
                      Something went wrong. Check your API key or network.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Composer */}
          <div className="border-t border-white/40 dark:border-white/5 glass px-4 md:px-6 py-4">
            <div className="max-w-3xl mx-auto">
              <div className="relative rainbow-border rounded-2xl">
                <div className="relative flex items-end gap-2 rounded-2xl glass-strong shadow-xl">
                  <textarea
                    ref={textareaRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={onKeyDown}
                    rows={1}
                    placeholder={
                      settings.apiKey
                        ? 'Ask Nova anything... (Shift+Enter for newline)'
                        : 'Add your Gemini API key in Settings to start chatting...'
                    }
                    className="flex-1 bg-transparent resize-none px-4 py-3.5 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none max-h-[220px]"
                    disabled={isStreaming}
                  />
                  {isStreaming ? (
                    <button
                      onClick={stopStreaming}
                      className="m-2 flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-red-500 to-rose-500 hover:brightness-110 text-white text-sm font-semibold shadow-lg shadow-red-500/30 transition"
                    >
                      <StopCircle size={16} />
                      Stop
                    </button>
                  ) : (
                    <button
                      onClick={handleSend}
                      disabled={!input.trim() || !settings.apiKey}
                      className="m-2 flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 text-white text-sm font-semibold glow-pulse disabled:opacity-40 disabled:cursor-not-allowed disabled:animation-none transition"
                    >
                      <Send size={16} />
                      Send
                    </button>
                  )}
                </div>
              </div>
              <p className="text-[11px] text-center text-gray-500 dark:text-gray-400 mt-3">
                <span className="text-gradient font-semibold">Nova</span> uses Google Gemini · Next.js 16 Route Handlers · MongoDB Atlas · Responses are AI-generated
              </p>
            </div>
          </div>
        </main>
      </div>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onSave={(s) => setSettings(s)}
      />
    </div>
  );
};

const EmptyState: React.FC<{
  onPick: (p: string) => void;
  hasApiKey: boolean;
  onOpenSettings: () => void;
}> = ({ onPick, hasApiKey, onOpenSettings }) => {
  const [showHint, setShowHint] = useState(false);
  return (
    <div className="flex flex-col items-center text-center py-8 md:py-14 fade-in-up">
      <div className="relative">
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 flex items-center justify-center text-white shadow-2xl brand-glow mb-4">
          <Sparkles size={36} />
        </div>
        <div className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white text-[10px] font-bold shadow-lg animate-bounce">
          ✨
        </div>
      </div>

      <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight">
        <span className="text-gradient">Hello, I'm Nova.</span>
      </h1>
      <p className="text-gray-600 dark:text-gray-300 mt-4 max-w-lg text-base">
        Your AI assistant powered by <strong className="text-gradient">Google Gemini</strong>. Ask questions, brainstorm ideas, write code, or just chat.
      </p>

      {!hasApiKey && (
        <button
          onClick={onOpenSettings}
          className="mt-6 flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white text-sm font-semibold shadow-xl shadow-orange-500/30 hover:brightness-110 transition"
        >
          <MessageSquare size={18} />
          Configure Gemini API key to start
        </button>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-10 w-full max-w-3xl">
        {SUGGESTIONS.map((s, i) => (
          <button
            key={i}
            onClick={() => hasApiKey && onPick(s.prompt)}
            disabled={!hasApiKey}
            className="group relative text-left p-5 rounded-2xl glass hover:scale-[1.02] transition-all duration-300 overflow-hidden disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 shadow-lg hover:shadow-2xl"
          >
            <div className={`absolute -top-10 -right-10 w-32 h-32 rounded-full bg-gradient-to-br ${s.gradient} opacity-20 group-hover:opacity-40 blur-2xl transition-opacity`} />
            <div className="relative flex items-start gap-3">
              <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${s.gradient} flex items-center justify-center text-xl shadow-lg flex-shrink-0`}>
                {s.icon}
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-gray-900 dark:text-white group-hover:text-gradient transition">
                  {s.title}
                </h3>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 line-clamp-2">
                  {s.prompt}
                </p>
              </div>
            </div>
          </button>
        ))}
      </div>

      <button
        onClick={() => setShowHint((v) => !v)}
        className="mt-10 text-xs text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 flex items-center gap-1.5 px-3 py-1.5 rounded-full glass transition"
      >
        <ChevronDown size={12} style={{ transform: showHint ? 'rotate(180deg)' : undefined, transition: 'transform 0.2s' }} />
        {showHint ? 'Hide' : 'View'} full-stack architecture · Next.js 16 · MongoDB Atlas
      </button>

      {showHint && (
        <div className="mt-4 max-w-3xl w-full text-left text-xs text-gray-700 dark:text-gray-300 glass-strong rounded-2xl p-5 leading-relaxed shadow-xl fade-in-up">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <strong className="text-gradient text-sm">Production Architecture · Ready for Next.js 16</strong>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <p className="font-semibold text-gray-900 dark:text-white mb-1.5">🔌 Route Handlers (Backend)</p>
              <ul className="space-y-1 text-[11px]">
                <li><code className="text-indigo-600 dark:text-indigo-400">GET/POST</code> <code>/api/conversations</code></li>
                <li><code className="text-indigo-600 dark:text-indigo-400">GET/PATCH/DEL</code> <code>/api/conversations/[id]</code></li>
                <li><code className="text-indigo-600 dark:text-indigo-400">POST</code> <code>/api/conversations/[id]/messages</code></li>
                <li><code className="text-indigo-600 dark:text-indigo-400">POST</code> <code>/api/chat/stream</code> · SSE streaming</li>
              </ul>
            </div>
            <div>
              <p className="font-semibold text-gray-900 dark:text-white mb-1.5">💾 Data Layer</p>
              <ul className="space-y-1 text-[11px]">
                <li>• <strong>MongoDB Atlas</strong> — collection: <code>conversations</code></li>
                <li>• Mongoose ODM for type-safe queries</li>
                <li>• Index on <code>updatedAt</code> + text search on <code>messages.content</code></li>
                <li>• Schema: <code>{`{ id, title, messages:[{role,content,timestamp}], createdAt, updatedAt }`}</code></li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
