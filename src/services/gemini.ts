import { Message, GeminiSettings } from '../types';

/**
 * Gemini API Service
 * -------------------
 * Calls Google's Gemini REST API directly from the browser.
 * In production you would proxy this through a Next.js Route Handler
 * to keep the API key secret and enable streaming via SSE.
 *
 * Supports streaming (server-sent events style) using the
 * `streamGenerateContent` endpoint.
 */

const API_BASE = 'https://generativelanguage.googleapis.com/v1beta';

export interface StreamCallbacks {
  onToken: (chunkText: string) => void;
  onDone: (fullText: string) => void;
  onError: (err: Error) => void;
}

function toGeminiParts(msgs: Message[]) {
  return msgs.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));
}

/**
 * Non-streaming request (fallback).
 */
export async function generateContent(
  settings: GeminiSettings,
  history: Message[],
  userMessage: string,
): Promise<string> {
  if (!settings.apiKey) throw new Error('Gemini API key is missing. Open Settings to add one.');

  const contents = toGeminiParts([...history, { id: '', role: 'user', content: userMessage, timestamp: 0 }]);

  const body: Record<string, unknown> = {
    contents,
    generationConfig: {
      temperature: settings.temperature,
    },
  };
  if (settings.systemPrompt) {
    (body as any).systemInstruction = {
      parts: [{ text: settings.systemPrompt }],
    };
  }

  const res = await fetch(
    `${API_BASE}/models/${settings.model}:generateContent?key=${encodeURIComponent(settings.apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 300)}`);
  }
  const data = await res.json();
  const text: string =
    data?.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join('') ?? '';
  return text;
}

/**
 * Streaming request using fetch + ReadableStream reader.
 * Parses NDJSON-like chunks that Gemini returns.
 */
export async function streamGenerateContent(
  settings: GeminiSettings,
  history: Message[],
  userMessage: string,
  callbacks: StreamCallbacks,
  signal?: AbortSignal,
): Promise<void> {
  if (!settings.apiKey) throw new Error('Gemini API key is missing. Open Settings to add one.');

  const contents = toGeminiParts([...history, { id: '', role: 'user', content: userMessage, timestamp: 0 }]);

  const body: Record<string, unknown> = {
    contents,
    generationConfig: {
      temperature: settings.temperature,
    },
  };
  if (settings.systemPrompt) {
    (body as any).systemInstruction = {
      parts: [{ text: settings.systemPrompt }],
    };
  }

  const res = await fetch(
    `${API_BASE}/models/${settings.model}:streamGenerateContent?alt=sse&key=${encodeURIComponent(settings.apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    },
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 500)}`);
  }

  const reader = res.body?.getReader();
  if (!reader) {
    throw new Error('Streaming not supported by your browser.');
  }

  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let full = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      // Parse SSE: lines starting with "data: "
      let lineEnd: number;
      while ((lineEnd = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, lineEnd).trim();
        buffer = buffer.slice(lineEnd + 1);
        if (!line.startsWith('data:')) continue;
        const jsonStr = line.slice(5).trim();
        if (!jsonStr || jsonStr === '[DONE]') continue;
        try {
          const json = JSON.parse(jsonStr);
          const chunk: string =
            json?.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join('') ?? '';
          if (chunk) {
            full += chunk;
            callbacks.onToken(chunk);
          }
        } catch {
          // ignore malformed chunk
        }
      }
    }
    callbacks.onDone(full);
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      callbacks.onDone(full);
      return;
    }
    callbacks.onError(err instanceof Error ? err : new Error(String(err)));
  }
}
