# Nova AI — AI-Powered Chatbot

A modern, full-stack chatbot application featuring streaming AI responses, conversation history, search, and dark mode.

## ✨ Features

- **Streaming AI responses** via Google Gemini API (`streamGenerateContent` with SSE parsing)
- **Conversation history** stored in MongoDB Atlas with full CRUD API
- **Conversation search** across titles and message content
- **Dark mode** with system preference detection
- **Customizable**: model picker, temperature slider, system prompt
- **Mobile responsive** with drawer-style sidebar
- **Markdown rendering** for rich AI responses (headings, lists, code blocks, quotes)
- **Docker-ready** setup for frontend + backend + MongoDB

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│  Frontend: Next.js 16 (App Router) / React             │
│  - Chat UI, streaming renderer, settings, search        │
│  - Tailwind CSS + dark mode                              │
└──────────────────────────┬──────────────────────────────┘
                           │ HTTPS / SSE
┌──────────────────────────▼──────────────────────────────┐
│  Backend: Next.js Route Handlers (Node.js under hood)   │
│  ├─ GET/POST   /api/conversations                       │
│  ├─ GET/PATCH  /api/conversations/[id]                  │
│  ├─ DELETE      /api/conversations/[id]                  │
│  ├─ POST        /api/conversations/[id]/messages        │
│  └─ POST        /api/chat/stream  (→ Gemini, SSE)       │
└──────────────────────────┬──────────────────────────────┘
                           │ Mongoose ODM
┌──────────────────────────▼──────────────────────────────┐
│  Database: MongoDB Atlas                                  │
│  Collection: conversations  { id, title, messages[],     │
│                                createdAt, updatedAt }     │
└──────────────────────────┬──────────────────────────────┘
                           │ REST
┌──────────────────────────▼──────────────────────────────┐
│  AI: Google Gemini API                                    │
│  Models: gemini-2.0-flash, gemini-1.5-flash, 1.5-pro   │
└──────────────────────────────────────────────────────────┘
```

## 🚀 Getting Started

### Prerequisites
- Node.js ≥ 18
- A free Gemini API key from [aistudio.google.com](https://aistudio.google.com/apikey)
- (Optional) MongoDB Atlas cluster or local MongoDB

### 1. Install

```bash
npm install
```

### 2. Configure

Create a `.env.local` file:

```env
GEMINI_API_KEY=your_gemini_api_key_here
MONGODB_URI=mongodb+srv://user:pass@cluster0.mongodb.net/nova-chat?retryWrites=true&w=majority
```

### 3. Run

```bash
npm run dev        # development
npm run build      # production build
npm run preview    # preview production build
```

## 🐳 Docker

```bash
# Build and run the full stack
docker-compose up -d --build

# Services exposed:
#   - http://localhost:3000   → Next.js app
#   - mongodb://localhost:27017 → Local MongoDB (for dev)
```

Example `Dockerfile`:

```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
EXPOSE 3000
CMD ["npm", "start"]
```

## 📁 Project Structure

```
src/
├── components/
│   ├── ChatMessage.tsx      # Individual message bubble
│   ├── Markdown.tsx         # Lightweight markdown renderer
│   ├── SettingsModal.tsx    # API key / model / temperature
│   └── Sidebar.tsx          # Conversation list + search
├── services/
│   ├── gemini.ts            # Gemini API client + streaming parser
│   └── storage.ts           # Conversation CRUD (swap for API calls)
├── types/
│   └── index.ts             # Message, Conversation, Settings types
├── App.tsx                   # Main chat orchestrator
├── main.tsx
└── index.css
```

## 🔌 API Reference (Next.js Route Handlers)

### `GET /api/conversations`
Returns all conversations sorted by `updatedAt` desc.

### `POST /api/conversations`
Body: `{ title?: string }` → creates a new conversation.

### `GET /api/conversations/[id]`
Returns a single conversation with messages.

### `PATCH /api/conversations/[id]`
Body: `{ title }` → rename conversation.

### `DELETE /api/conversations/[id]`
Permanently removes a conversation.

### `POST /api/conversations/[id]/messages`
Body: `{ role: 'user'|'assistant', content: string }`
Appends a message. Used to persist turns after streaming completes.

### `POST /api/chat/stream`
Body: `{ conversationId, message, history, model, temperature }`
Streams Gemini tokens back to the client as Server-Sent Events. Keeps the API key server-side.

## 🧠 AI Integration Notes

- **Streaming**: Parses `text/event-stream` chunks from `streamGenerateContent?alt=sse`.
- **Context window**: Last 20 messages sent as history to stay within token limits.
- **System instruction**: Configurable via Settings; passed as `systemInstruction.parts[].text`.
- **Abort support**: `AbortController` lets users stop generation mid-stream.

## 🔒 Security

- Never expose `GEMINI_API_KEY` in client code. The current demo stores it in `localStorage` for **portability only**. In production, always proxy through a Route Handler.
- Add rate limiting and user authentication before deploying publicly.
- Sanitize user input before rendering (done via HTML escaping in `Markdown.tsx`).

## 📜 License

MIT — use, fork, and build something great.
