import { WebSocketServer as WSServer, WebSocket } from 'ws';
import type { IncomingMessage } from 'http';
import { ConversationService } from '../conversation/ConversationService';
import { parseClientMessage, buildServerMessage } from './handlers';

/**
 * WebSocket Transport Layer
 *
 * Handles connection lifecycle, message routing, and raw frame I/O.
 * All business logic lives in ConversationService — this layer only
 * translates between wire format and domain calls.
 */
export class WebSocketServer {
  private readonly wss: WSServer;

  constructor(
    port: number,
    private readonly conversationService: ConversationService
  ) {
    this.wss = new WSServer({ port });
    this.wss.on('connection', this.onConnection.bind(this));
    this.wss.on('error', (err) => console.error('[WS] Server error:', err));
    console.log(`[WS] Listening on ws://0.0.0.0:${port}`);
  }

  private onConnection(ws: WebSocket, req: IncomingMessage): void {
    const ip = req.socket.remoteAddress ?? 'unknown';
    console.log(`[WS] Client connected from ${ip}`);

    ws.on('message', (raw) => this.onMessage(ws, raw.toString()));
    ws.on('close', () => console.log(`[WS] Client disconnected from ${ip}`));
    ws.on('error', (err) => console.error(`[WS] Client error (${ip}):`, err.message));
  }

  private async onMessage(ws: WebSocket, raw: string): Promise<void> {
    // ── Parse ────────────────────────────────────────────────────────────────
    const parsed = parseClientMessage(raw);
    if (!parsed.ok) {
      this.send(ws, buildServerMessage({ type: 'error', message: parsed.error }));
      return;
    }

    const { type, payload } = parsed;

    // ── Dispatch ─────────────────────────────────────────────────────────────
    switch (type) {
      case 'new_session': {
        try {
          const sessionId = await this.conversationService.createSession();
          this.send(ws, buildServerMessage({ type: 'session_created', sessionId }));
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Failed to create session';
          this.send(ws, buildServerMessage({ type: 'error', message: msg }));
        }
        break;
      }

      case 'message': {
        const { sessionId, content } = payload as { sessionId: string; content: string };

        if (!sessionId || typeof sessionId !== 'string') {
          this.send(ws, buildServerMessage({ type: 'error', message: 'sessionId is required' }));
          return;
        }
        if (!content || typeof content !== 'string' || !content.trim()) {
          this.send(ws, buildServerMessage({ type: 'error', message: 'content must be a non-empty string' }));
          return;
        }

        this.send(ws, buildServerMessage({ type: 'stream_start' }));

        await this.conversationService.handleTurn(
          { sessionId, userMessage: content.trim() },
          {
            onChunk: (delta) => {
              this.send(ws, buildServerMessage({ type: 'stream_chunk', delta }));
            },
            onDone: ({ fullResponse }) => {
              this.send(
                ws,
                buildServerMessage({ type: 'stream_end', content: fullResponse })
              );
            },
            onError: (err) => {
              this.send(ws, buildServerMessage({ type: 'error', message: err.message }));
            },
          }
        );
        break;
      }

      default:
        this.send(ws, buildServerMessage({ type: 'error', message: `Unknown message type: ${type}` }));
    }
  }

  private send(ws: WebSocket, data: string): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(data);
    }
  }

  close(): void {
    this.wss.close();
  }
}
