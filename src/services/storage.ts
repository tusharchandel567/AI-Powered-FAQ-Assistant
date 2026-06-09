import { Conversation, Message } from '../types';

/**
 * Storage Service
 * ----------------
 * In a full Next.js + MongoDB setup, these methods would call
 * API Route Handlers that talk to MongoDB Atlas.
 *
 * For a portable, self-contained demo we persist to IndexedDB/localStorage,
 * but the interface (CRUD shape) is identical to what a real backend would expose:
 *
 *   GET    /api/conversations           -> listConversations()
 *   POST   /api/conversations           -> createConversation()
 *   GET    /api/conversations/[id]      -> getConversation()
 *   PATCH  /api/conversations/[id]      -> updateConversation()
 *   DELETE /api/conversations/[id]      -> deleteConversation()
 *   POST   /api/conversations/[id]/messages -> appendMessage()
 */

const STORAGE_KEY = 'nova_chat_conversations_v1';
const THEME_KEY = 'nova_chat_theme';
const SETTINGS_KEY = 'nova_chat_settings';

function read(): Conversation[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function write(data: Conversation[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function uid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

export const storage = {
  listConversations(): Conversation[] {
    return read().sort((a, b) => b.updatedAt - a.updatedAt);
  },

  searchConversations(query: string): Conversation[] {
    const q = query.trim().toLowerCase();
    if (!q) return storage.listConversations();
    return read()
      .filter((c) => {
        if (c.title.toLowerCase().includes(q)) return true;
        return c.messages.some((m) => m.content.toLowerCase().includes(q));
      })
      .sort((a, b) => b.updatedAt - a.updatedAt);
  },

  getConversation(id: string): Conversation | null {
    return read().find((c) => c.id === id) || null;
  },

  createConversation(title = 'New chat'): Conversation {
    const now = Date.now();
    const conv: Conversation = {
      id: uid('conv'),
      title,
      messages: [],
      createdAt: now,
      updatedAt: now,
    };
    const all = read();
    all.push(conv);
    write(all);
    return conv;
  },

  updateConversation(id: string, patch: Partial<Conversation>): Conversation | null {
    const all = read();
    const idx = all.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    all[idx] = { ...all[idx], ...patch, updatedAt: Date.now() };
    write(all);
    return all[idx];
  },

  appendMessage(
    conversationId: string,
    message: Omit<Message, 'id' | 'timestamp'>,
  ): { conversation: Conversation; message: Message } | null {
    const all = read();
    const idx = all.findIndex((c) => c.id === conversationId);
    if (idx === -1) return null;
    const full: Message = {
      ...message,
      id: uid('msg'),
      timestamp: Date.now(),
    };
    all[idx].messages.push(full);
    all[idx].updatedAt = Date.now();
    // Auto-title: first user message
    if (all[idx].messages.length === 1 && full.role === 'user') {
      all[idx].title = full.content.slice(0, 60) || 'New chat';
    }
    write(all);
    return { conversation: all[idx], message: full };
  },

  deleteConversation(id: string): boolean {
    const all = read().filter((c) => c.id !== id);
    write(all);
    return true;
  },

  clearAll(): void {
    write([]);
  },
};

export const appStorage = {
  getTheme(): 'light' | 'dark' {
    const v = localStorage.getItem(THEME_KEY);
    if (v === 'light' || v === 'dark') return v;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  },
  setTheme(t: 'light' | 'dark') {
    localStorage.setItem(THEME_KEY, t);
  },
  getSettings<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return fallback;
      const obj = JSON.parse(raw);
      return (obj[key] as T) ?? fallback;
    } catch {
      return fallback;
    }
  },
  setSettings<T>(key: string, value: T) {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      const obj = raw ? JSON.parse(raw) : {};
      obj[key] = value;
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(obj));
    } catch {
      // ignore
    }
  },
};
