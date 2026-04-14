/**
 * Wire-format helpers for the WebSocket protocol.
 *
 * Client → Server messages:
 *   { type: 'new_session' }
 *   { type: 'message', payload: { sessionId: string, content: string } }
 *
 * Server → Client messages:
 *   { type: 'session_created', sessionId: string }
 *   { type: 'stream_start' }
 *   { type: 'stream_chunk',   delta: string }
 *   { type: 'stream_end',     content: string }
 *   { type: 'error',          message: string }
 */

type ParseSuccess = { ok: true; type: string; payload: Record<string, unknown> };
type ParseFailure = { ok: false; error: string };

export function parseClientMessage(raw: string): ParseSuccess | ParseFailure {
  try {
    const data = JSON.parse(raw) as unknown;

    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return { ok: false, error: 'Message must be a JSON object' };
    }

    const obj = data as Record<string, unknown>;

    if (typeof obj['type'] !== 'string') {
      return { ok: false, error: 'Message must have a string "type" field' };
    }

    return { ok: true, type: obj['type'], payload: obj };
  } catch {
    return { ok: false, error: 'Invalid JSON' };
  }
}

type ServerMessagePayload =
  | { type: 'session_created'; sessionId: string }
  | { type: 'stream_start' }
  | { type: 'stream_chunk'; delta: string }
  | { type: 'stream_end'; content: string }
  | { type: 'error'; message: string };

export function buildServerMessage(payload: ServerMessagePayload): string {
  return JSON.stringify(payload);
}
