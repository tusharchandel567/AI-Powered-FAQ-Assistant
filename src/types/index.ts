export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
}

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
}

export interface GeminiSettings {
  apiKey: string;
  model: string;
  temperature: number;
  systemPrompt: string;
}

export const DEFAULT_SETTINGS: GeminiSettings = {
  apiKey: '',
  model: 'gemini-2.0-flash',
  temperature: 0.7,
  systemPrompt:
    'You are Nova, a friendly, helpful, and knowledgeable AI assistant powered by Google Gemini. Answer user questions accurately, concisely, and with a warm tone. Use markdown formatting when helpful (lists, bold, code blocks). If you do not know something, say so clearly.',
};

export const GEMINI_MODELS = [
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
  'gemini-1.5-flash',
  'gemini-1.5-pro',
];
