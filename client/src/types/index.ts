export type MessageRole = 'user' | 'assistant';

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  /** True while the assistant message is still being streamed */
  streaming?: boolean;
}

// ─── WebSocket wire types ────────────────────────────────────────────────────

export interface ClientNewSessionMessage {
  type: 'new_session';
}

export interface ClientChatMessage {
  type: 'message';
  sessionId: string;
  content: string;
}

export type ClientMessage = ClientNewSessionMessage | ClientChatMessage;

export type ServerMessage =
  | { type: 'session_created'; sessionId: string }
  | { type: 'stream_start' }
  | { type: 'stream_chunk'; delta: string }
  | { type: 'stream_end'; content: string }
  | { type: 'error'; message: string };

// ─── Hook types ──────────────────────────────────────────────────────────────

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'error';
