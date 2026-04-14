import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ChatMessage,
  ClientMessage,
  ConnectionStatus,
  ServerMessage,
} from '../types';

const WS_URL =
  import.meta.env['VITE_WS_URL'] ??
  (window.location.protocol === 'https:'
    ? `wss://${window.location.host}/ws`
    : `ws://${window.location.host}/ws`);

const RECONNECT_DELAY_MS = 2_500;
const MAX_RECONNECT_ATTEMPTS = 6;

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export interface UseWebSocketReturn {
  messages: ChatMessage[];
  status: ConnectionStatus;
  sessionId: string | null;
  isStreaming: boolean;
  sendMessage: (content: string) => void;
  startNewSession: () => void;
  clearMessages: () => void;
}

export function useWebSocket(): UseWebSocketReturn {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectAttempts = useRef(0);
  const streamingIdRef = useRef<string | null>(null);

  // ── Helpers ─────────────────────────────────────────────────────────────────

  const appendStreamChunk = useCallback((delta: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === streamingIdRef.current
          ? { ...m, content: m.content + delta }
          : m
      )
    );
  }, []);

  const finaliseStream = useCallback(() => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === streamingIdRef.current ? { ...m, streaming: false } : m
      )
    );
    streamingIdRef.current = null;
    setIsStreaming(false);
  }, []);

  // ── Server message handler ──────────────────────────────────────────────────

  const handleServerMessage = useCallback(
    (raw: string) => {
      let msg: ServerMessage;
      try {
        msg = JSON.parse(raw) as ServerMessage;
      } catch {
        console.error('[WS] Failed to parse server message:', raw);
        return;
      }

      switch (msg.type) {
        case 'session_created':
          setSessionId(msg.sessionId);
          break;

        case 'stream_start': {
          const id = generateId();
          streamingIdRef.current = id;
          setIsStreaming(true);
          setMessages((prev) => [
            ...prev,
            { id, role: 'assistant', content: '', streaming: true },
          ]);
          break;
        }

        case 'stream_chunk':
          appendStreamChunk(msg.delta);
          break;

        case 'stream_end':
          finaliseStream();
          break;

        case 'error':
          console.error('[WS] Server error:', msg.message);
          finaliseStream();
          setMessages((prev) => [
            ...prev,
            {
              id: generateId(),
              role: 'assistant',
              content: `⚠️ ${msg.message}`,
              streaming: false,
            },
          ]);
          break;
      }
    },
    [appendStreamChunk, finaliseStream]
  );

  // ── Connection management ───────────────────────────────────────────────────

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    setStatus('connecting');
    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('[WS] Connected');
      setStatus('connected');
      reconnectAttempts.current = 0;
      // Request a new session on every fresh connection
      ws.send(JSON.stringify({ type: 'new_session' } satisfies ClientMessage));
    };

    ws.onmessage = (e: MessageEvent<string>) => handleServerMessage(e.data);

    ws.onclose = () => {
      console.log('[WS] Disconnected');
      setStatus('disconnected');
      wsRef.current = null;

      if (reconnectAttempts.current < MAX_RECONNECT_ATTEMPTS) {
        reconnectAttempts.current += 1;
        setTimeout(connect, RECONNECT_DELAY_MS);
      } else {
        setStatus('error');
      }
    };

    ws.onerror = () => {
      console.error('[WS] Connection error');
      setStatus('error');
    };
  }, [handleServerMessage]);

  useEffect(() => {
    connect();
    return () => {
      wsRef.current?.close();
    };
  }, [connect]);

  // ── Public API ──────────────────────────────────────────────────────────────

  const sendMessage = useCallback(
    (content: string) => {
      if (!content.trim() || !sessionId || !wsRef.current) return;
      if (wsRef.current.readyState !== WebSocket.OPEN) return;

      const userMessage: ChatMessage = {
        id: generateId(),
        role: 'user',
        content: content.trim(),
      };
      setMessages((prev) => [...prev, userMessage]);

      const outgoing: ClientMessage = {
        type: 'message',
        sessionId,
        content: content.trim(),
      };
      wsRef.current.send(JSON.stringify(outgoing));
    },
    [sessionId]
  );

  const startNewSession = useCallback(() => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    setMessages([]);
    setSessionId(null);
    wsRef.current.send(JSON.stringify({ type: 'new_session' } satisfies ClientMessage));
  }, []);

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  return {
    messages,
    status,
    sessionId,
    isStreaming,
    sendMessage,
    startNewSession,
    clearMessages,
  };
}
