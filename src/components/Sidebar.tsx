import React, { useState } from 'react';
import {
  MessageSquarePlus,
  Search,
  Trash2,
  Sparkles,
  Menu,
  X,
  Settings as SettingsIcon,
  Moon,
  Sun,
  Database,
} from 'lucide-react';
import type { Conversation } from '../types';

interface Props {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  onOpenSettings: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  hasApiKey: boolean;
}

function formatDate(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  if (sameDay) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const diffDays = Math.floor((now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 7) return d.toLocaleDateString([], { weekday: 'short' });
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export const Sidebar: React.FC<Props> = ({
  conversations,
  activeId,
  onSelect,
  onNew,
  onDelete,
  onOpenSettings,
  searchQuery,
  onSearchChange,
  theme,
  onToggleTheme,
  hasApiKey,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const renderList = (
    <div className="flex-1 overflow-y-auto mt-3 space-y-1.5 pr-1">
      {conversations.length === 0 && (
        <div className="text-sm text-gray-500 dark:text-gray-400 px-3 py-10 text-center">
          <Sparkles size={24} className="mx-auto mb-2 text-gradient" />
          No conversations yet.
          <br />
          Start a new chat!
        </div>
      )}
      {conversations.map((c) => {
        const preview =
          c.messages[c.messages.length - 1]?.content?.slice(0, 80) ?? 'Empty conversation';
        const isActive = c.id === activeId;
        return (
          <div
            key={c.id}
            className={`group relative rounded-2xl transition-all cursor-pointer overflow-hidden ${
              isActive
                ? 'glass-strong shadow-lg ring-1 ring-indigo-400/40'
                : 'hover:glass shadow-sm'
            }`}
            onClick={() => {
              onSelect(c.id);
              setMobileOpen(false);
            }}
          >
            {isActive && (
              <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/10 via-violet-500/10 to-fuchsia-500/10 pointer-events-none" />
            )}
            <div className="relative px-3 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold text-sm truncate text-gray-900 dark:text-white">
                  {c.title}
                </h3>
                <span className="text-[10px] text-gray-500 dark:text-gray-400 flex-shrink-0">
                  {formatDate(c.updatedAt)}
                </span>
              </div>
              <p className="text-xs text-gray-600 dark:text-gray-400 truncate mt-0.5">
                {preview}
              </p>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (confirmDelete === c.id) {
                  onDelete(c.id);
                  setConfirmDelete(null);
                } else {
                  setConfirmDelete(c.id);
                  setTimeout(() => setConfirmDelete((v) => (v === c.id ? null : v)), 2500);
                }
              }}
              className={`absolute top-2 right-2 p-1 rounded-lg transition ${
                confirmDelete === c.id
                  ? 'bg-gradient-to-r from-red-500 to-rose-500 text-white shadow-lg'
                  : 'opacity-0 group-hover:opacity-100 bg-black/5 dark:bg-white/10 text-gray-500 hover:text-red-500'
              }`}
              aria-label="Delete conversation"
              title={confirmDelete === c.id ? 'Click again to confirm' : 'Delete'}
            >
              <Trash2 size={13} />
            </button>
          </div>
        );
      })}
    </div>
  );

  const sidebarInner = (
    <div className="flex flex-col h-full w-full">
      {/* Brand */}
      <div className="flex items-center gap-3 px-4 pt-5 pb-3">
        <div className="relative">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 flex items-center justify-center text-white shadow-xl brand-glow">
            <Sparkles size={20} />
          </div>
          <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-white dark:border-gray-900 animate-pulse" />
        </div>
        <div>
          <h1 className="font-extrabold text-lg text-gradient leading-tight">Nova AI</h1>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 flex items-center gap-1">
            <Database size={10} /> Gemini · MongoDB · Next.js 16
          </p>
        </div>
      </div>

      {/* New chat */}
      <div className="px-3 mt-1">
        <button
          onClick={() => {
            onNew();
            setMobileOpen(false);
          }}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500 text-white text-sm font-bold shadow-xl glow-pulse hover:brightness-110 transition"
        >
          <MessageSquarePlus size={18} />
          New conversation
        </button>
      </div>

      {/* Search */}
      <div className="px-3 mt-4">
        <div className="relative">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search conversations..."
            className="w-full pl-10 pr-3 py-2.5 text-sm rounded-2xl glass focus:outline-none focus:ring-2 focus:ring-indigo-400/50 text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500"
          />
        </div>
      </div>

      {renderList}

      {/* Footer */}
      <div className="border-t border-white/40 dark:border-white/5 p-3 mt-2 mx-2 mb-2 rounded-2xl glass">
        <div className={`flex items-center gap-2 text-xs mb-2.5 px-1 ${hasApiKey ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
          <div className={`w-2 h-2 rounded-full ${hasApiKey ? 'bg-emerald-500' : 'bg-amber-500'} animate-pulse shadow-lg`} style={{ boxShadow: `0 0 8px ${hasApiKey ? '#10b981' : '#f59e0b'}` }} />
          {hasApiKey ? 'Gemini · Connected' : 'Configure API key to start'}
        </div>
        <div className="flex gap-2">
          <button
            onClick={onOpenSettings}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-white/60 dark:bg-white/5 hover:bg-white dark:hover:bg-white/10 text-gray-700 dark:text-gray-200 text-xs font-semibold transition border border-white/50 dark:border-white/5"
          >
            <SettingsIcon size={14} />
            Settings
          </button>
          <button
            onClick={onToggleTheme}
            className="flex items-center justify-center w-11 py-2.5 rounded-xl bg-white/60 dark:bg-white/5 hover:bg-white dark:hover:bg-white/10 text-gray-700 dark:text-gray-200 transition border border-white/50 dark:border-white/5"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-30 flex items-center justify-between px-4 py-3 glass border-b border-white/40 dark:border-white/5">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 flex items-center justify-center text-white brand-glow">
            <Sparkles size={16} />
          </div>
          <span className="font-extrabold text-gradient">Nova AI</span>
        </div>
        <button
          onClick={() => setMobileOpen(true)}
          className="p-2 rounded-xl glass text-gray-700 dark:text-gray-200"
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>
      </div>

      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-80 flex-shrink-0 h-screen glass border-r border-white/40 dark:border-white/5">
        {sidebarInner}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-40">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-80 max-w-[85%] bg-white/95 dark:bg-gray-950/95 backdrop-blur-2xl shadow-2xl flex flex-col border-r border-white/50 dark:border-white/5">
            <div className="flex justify-end p-2">
              <button
                onClick={() => setMobileOpen(false)}
                className="p-2 rounded-xl glass"
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>
            {sidebarInner}
          </aside>
        </div>
      )}
    </>
  );
};
