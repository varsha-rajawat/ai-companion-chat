import { SessionRepository } from '../db/SessionRepository';
import { OpenAIService } from '../llm/OpenAIService';
import { config } from '../config';
import type { LLMMessage } from '../llm/types';
import type { ConversationContext, StreamCallbacks } from './types';

/**
 * Conversation Logic Layer
 *
 * Orchestrates the full turn lifecycle:
 *   1. Resolve / create the session
 *   2. Load recent history from PostgreSQL
 *   3. Append the new user message and stream from OpenAI
 *   4. Persist the completed exchange atomically
 */
export class ConversationService {
  constructor(
    private readonly sessionRepo: SessionRepository,
    private readonly llmService: OpenAIService
  ) {}

  /**
   * Process one conversational turn.
   * Streams tokens via callbacks; never throws — errors are forwarded via onError.
   */
  async handleTurn(
    context: ConversationContext,
    callbacks: StreamCallbacks
  ): Promise<void> {
    const { sessionId, userMessage } = context;
    const { onChunk, onDone, onError } = callbacks;

    try {
      // 1. Verify session exists
      const session = await this.sessionRepo.getSession(sessionId);
      if (!session) {
        throw new Error(`Session not found: ${sessionId}`);
      }

      // 2. Load conversation history
      const history = await this.sessionRepo.getRecentMessages(
        sessionId,
        config.session.maxHistoryMessages
      );

      // 3. Build message array for the LLM
      const messages: LLMMessage[] = [
        ...history.map((m) => ({
          role: m.role as LLMMessage['role'],
          content: m.content,
        })),
        { role: 'user', content: userMessage },
      ];

      // 4. Stream completion
      const fullResponse = await this.llmService.streamCompletion({
        messages,
        onChunk: ({ delta, done }) => {
          if (!done && delta) {
            onChunk(delta);
          }
        },
        onError,
      });

      if (!fullResponse) {
        throw new Error('LLM returned an empty response');
      }

      // 5. Persist the exchange atomically
      await this.sessionRepo.saveExchange(sessionId, userMessage, fullResponse);

      onDone({ sessionId, fullResponse });
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      console.error(`[Conversation] Turn error (session=${sessionId}):`, error.message);
      onError(error);
    }
  }

  /** Create a new session and return its id. */
  async createSession(): Promise<string> {
    const session = await this.sessionRepo.createSession();
    return session.id;
  }
}
