import { query, withTransaction } from './database';
import type { PoolClient } from 'pg';

// ─── Domain types ────────────────────────────────────────────────────────────

export type MessageRole = 'user' | 'assistant' | 'system';

export interface DBMessage {
  id: string;
  session_id: string;
  role: MessageRole;
  content: string;
  token_count: number | null;
  created_at: Date;
}

export interface DBSession {
  id: string;
  title: string;
  created_at: Date;
  updated_at: Date;
}

// ─── Repository ──────────────────────────────────────────────────────────────

export class SessionRepository {
  /** Create a brand-new session row and return it. */
  async createSession(title = 'New Conversation'): Promise<DBSession> {
    const result = await query<DBSession>(
      'INSERT INTO sessions (title) VALUES ($1) RETURNING *',
      [title]
    );
    const row = result.rows[0];
    if (!row) throw new Error('Failed to create session');
    return row;
  }

  /** Retrieve a session by id, or null if it doesn't exist. */
  async getSession(sessionId: string): Promise<DBSession | null> {
    const result = await query<DBSession>(
      'SELECT * FROM sessions WHERE id = $1',
      [sessionId]
    );
    return result.rows[0] ?? null;
  }

  /**
   * Persist a single message.
   * Optionally pass a client to participate in a caller-owned transaction.
   */
  async saveMessage(
    sessionId: string,
    role: MessageRole,
    content: string,
    tokenCount?: number,
    client?: PoolClient
  ): Promise<DBMessage> {
    const sql = `
      INSERT INTO messages (session_id, role, content, token_count)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;
    const params = [sessionId, role, content, tokenCount ?? null];
    const result = client
      ? await client.query<DBMessage>(sql, params)
      : await query<DBMessage>(sql, params);
    const row = result.rows[0];
    if (!row) throw new Error('Failed to save message');
    return row;
  }

  /**
   * Fetch the N most-recent messages for a session, returned in ascending
   * chronological order (oldest first) so they can be fed directly to the
   * OpenAI messages array.
   */
  async getRecentMessages(
    sessionId: string,
    limit: number
  ): Promise<DBMessage[]> {
    // Inner query grabs the N most-recent rows; outer query re-orders them ASC
    const result = await query<DBMessage>(
      `
      SELECT * FROM (
        SELECT * FROM messages
        WHERE session_id = $1
        ORDER BY created_at DESC
        LIMIT $2
      ) sub
      ORDER BY created_at ASC
      `,
      [sessionId, limit]
    );
    return result.rows;
  }

  /**
   * Atomically save a user message + an assistant message, ensuring the pair
   * is always written together or not at all.
   */
  async saveExchange(
    sessionId: string,
    userContent: string,
    assistantContent: string
  ): Promise<{ userMessage: DBMessage; assistantMessage: DBMessage }> {
    return withTransaction(async (client) => {
      const userMessage = await this.saveMessage(
        sessionId,
        'user',
        userContent,
        undefined,
        client
      );
      const assistantMessage = await this.saveMessage(
        sessionId,
        'assistant',
        assistantContent,
        undefined,
        client
      );
      return { userMessage, assistantMessage };
    });
  }
}
