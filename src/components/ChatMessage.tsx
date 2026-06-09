import React, { useState } from 'react';
import { Copy, Check, Bot, User, AlertCircle } from 'lucide-react';
import { Markdown } from './Markdown';
import type { Message } from '../types';

interface Props {
  message: Message;
  isStreaming?: boolean;
  isError?: boolean;
}

export const ChatMessage: React.FC<Props> = ({ message, isStreaming, isError }) => {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  };

  const time = new Date(message.timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className={`flex gap-3 md:gap-4 ${isUser ? 'flex-row-reverse' : ''}`}>
      <div
        className={`relative flex-shrink-0 w-10 h-10 md:w-11 md:h-11 rounded-2xl flex items-center justify-center text-white shadow-lg ${
          isUser
            ? 'bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500'
            : isError
            ? 'bg-gradient-to-br from-red-500 to-rose-500'
            : 'bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-500'
        }`}
        style={
          !isUser && !isError
            ? { boxShadow: '0 8px 24px -8px rgba(16, 185, 129, 0.5)' }
            : isUser
            ? { boxShadow: '0 8px 24px -8px rgba(139, 92, 246, 0.55)' }
            : undefined
        }
      >
        {isUser ? <User size={17} /> : isError ? <AlertCircle size={17} /> : <Bot size={17} />}
      </div>

      <div className={`flex-1 max-w-[85%] ${isUser ? 'items-end' : 'items-start'} flex flex-col`}>
        <div
          className={`relative rounded-3xl px-4 md:px-5 py-3.5 md:py-4 shadow-xl border overflow-hidden ${
            isUser
              ? 'bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white border-white/20 rounded-tr-md'
              : isError
              ? 'bg-red-50/90 dark:bg-red-950/40 text-red-900 dark:text-red-200 border-red-200/60 dark:border-red-900/40 rounded-tl-md backdrop-blur-xl'
              : 'glass-strong text-gray-800 dark:text-gray-100 rounded-tl-md'
          }`}
        >
          {!isUser && !isError && (
            <div className="absolute -top-8 -right-8 w-24 h-24 rounded-full bg-gradient-to-br from-emerald-400/30 to-cyan-400/30 blur-2xl pointer-events-none" />
          )}
          {isUser && (
            <div className="absolute -bottom-8 -left-8 w-24 h-24 rounded-full bg-gradient-to-br from-pink-400/40 to-indigo-400/40 blur-2xl pointer-events-none" />
          )}
          <div className="relative">
            {isUser ? (
              <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
            ) : isError ? (
              <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
            ) : (
              <Markdown text={message.content} />
            )}
            {isStreaming && <span className="stream-caret" />}
          </div>
        </div>

        <div
          className={`flex items-center gap-2 mt-1.5 text-[11px] text-gray-500 dark:text-gray-400 ${
            isUser ? 'flex-row-reverse' : ''
          }`}
        >
          <span>{time}</span>
          {!isStreaming && (
            <button
              onClick={onCopy}
              className="flex items-center gap-1 hover:text-indigo-600 dark:hover:text-indigo-400 transition"
              aria-label="Copy"
            >
              {copied ? <Check size={12} /> : <Copy size={12} />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
