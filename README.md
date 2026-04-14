# AI Companion Chat

A full-stack real-time conversational AI application built with strict TypeScript, React, Node.js, WebSockets, and the OpenAI API. LLM responses stream token-by-token from the server to the client via a persistent WebSocket connection. Conversation history is persisted per-session in PostgreSQL.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│  Client (React + Vite)                                          │
│  ┌──────────┐  ┌─────────────┐  ┌────────────────────────────┐ │
│  │  Chat.tsx│  │MessageList  │  │  useWebSocket (hook)        │ │
│  │  (shell) │  │Message.tsx  │  │  – manages WS lifecycle     │ │
│  │          │  │             │  │  – streams tokens into state│ │
│  └──────────┘  └─────────────┘  └────────────────────────────┘ │
└──────────────────────────── WebSocket ──────────────────────────┘
                                   │
┌──────────────────────────────────▼──────────────────────────────┐
│  Server (Node.js + TypeScript)                                  │
│  ┌──────────────────┐                                           │
│  │  WebSocketServer  │  ← Transport layer (ws library)          │
│  └────────┬─────────┘                                           │
│           │                                                      │
│  ┌────────▼─────────┐                                           │
│  │ConversationService│  ← Conversation logic layer              │
│  └────────┬─────────┘                                           │
│      ┌────┴────┐                                                 │
│  ┌───▼───┐ ┌──▼──────────┐                                      │
│  │OpenAI │ │SessionRepo  │  ← LLM orchestration / Data layers   │
│  │Service│ │(PostgreSQL) │                                       │
│  └───────┘ └─────────────┘                                      │
└─────────────────────────────────────────────────────────────────┘
```

### WebSocket Protocol

| Direction | Message | Fields |
|-----------|---------|--------|
| C → S | `new_session` | — |
| C → S | `message` | `sessionId`, `content` |
| S → C | `session_created` | `sessionId` |
| S → C | `stream_start` | — |
| S → C | `stream_chunk` | `delta` |
| S → C | `stream_end` | `content` |
| S → C | `error` | `message` |

---

## Prerequisites

- Node.js 20+
- PostgreSQL 14+ (or Docker)
- An OpenAI API key

---

## Local Development

### 1. Clone and configure

```bash
git clone https://github.com/your-username/ai-companion-chat.git
cd ai-companion-chat
cp .env.example .env
# Edit .env and fill in OPENAI_API_KEY and PGPASSWORD
```

### 2. Start PostgreSQL (Docker)

```bash
docker compose up postgres -d
```

### 3. Run database migrations

```bash
cd server
npm install
npm run db:migrate
cd ..
```

### 4. Start the backend

```bash
cd server
npm run dev      # tsx watch — restarts on file changes
```

### 5. Start the frontend

```bash
cd client
npm install
npm run dev      # Vite dev server on http://localhost:3000
```

Open [http://localhost:3000](http://localhost:3000).

---

## Production Build (Docker Compose)

```bash
cp .env.example .env   # fill in real values
docker compose up --build -d
```

- Frontend: http://localhost:3000
- Backend WebSocket: ws://localhost:8080

---

## AWS EC2 Deployment

### EC2 setup (one-time)

```bash
# On your EC2 instance (Ubuntu 22.04)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs postgresql

# Install PM2 globally
sudo npm install -g pm2

# Set up PostgreSQL
sudo -u postgres psql -c "CREATE DATABASE ai_companion;"
sudo -u postgres psql -c "ALTER USER postgres PASSWORD 'your_secure_password';"
```

### GitHub Actions secrets required

| Secret | Description |
|--------|-------------|
| `EC2_HOST` | Public IP or hostname of your EC2 instance |
| `EC2_USER` | SSH user (e.g. `ubuntu`) |
| `EC2_SSH_PRIVATE_KEY` | Contents of your `.pem` key file |
| `VITE_WS_URL` | WebSocket URL, e.g. `wss://your-domain.com/ws` |

Push to `main` → CI runs → if green, the workflow SSH-deploys to EC2 and restarts the PM2 process automatically.

### Environment variables on EC2

Create `~/ai-companion-chat/.env` on the server with your production values (same format as `.env.example`). The deploy script never overwrites this file.

---

## Project Structure

```
ai-companion-chat/
├── client/                    # React + TypeScript frontend
│   ├── src/
│   │   ├── components/        # Chat, MessageList, Message, MessageInput
│   │   ├── hooks/             # useWebSocket
│   │   └── types/             # Shared type definitions
│   ├── Dockerfile
│   ├── nginx.conf
│   └── vite.config.ts
├── server/                    # Node.js + TypeScript backend
│   ├── src/
│   │   ├── config/            # Centralised config from env vars
│   │   ├── conversation/      # Conversation logic layer
│   │   ├── db/                # Data layer + migrations
│   │   ├── llm/               # LLM orchestration (OpenAI)
│   │   └── websocket/         # Transport layer
│   └── Dockerfile
├── .github/workflows/         # CI/CD pipeline
├── docker-compose.yml
└── .env.example
```

---

## Key Design Decisions

**Layered backend** — WebSocket, conversation, LLM, and data concerns are strictly separated. Swapping OpenAI for another provider only requires changes in `server/src/llm/OpenAIService.ts`.

**Atomic exchange persistence** — `SessionRepository.saveExchange()` wraps the user + assistant message inserts in a single PostgreSQL transaction, preventing orphaned messages if the server crashes mid-write.

**Session history windowing** — Only the N most-recent messages (configurable via `MAX_HISTORY_MESSAGES`) are sent to the LLM to keep token costs bounded while maintaining coherent context.

**Reconnecting WebSocket hook** — `useWebSocket` handles disconnects with exponential backoff (up to 6 retries), so brief network blips recover automatically without user intervention.
