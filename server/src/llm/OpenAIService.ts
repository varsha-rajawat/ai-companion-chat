import OpenAI from 'openai';
import { config } from '../config';
import type { LLMMessage, LLMStreamOptions } from './types';

/**
 * LLM Orchestration Layer
 *
 * Wraps the OpenAI SDK and exposes a single streaming method.
 * Keeping this isolated means swapping providers (Anthropic, Gemini, etc.)
 * requires changes only in this file.
 */
export class OpenAIService {
  private readonly client: OpenAI;
  private readonly model: string;

  constructor() {
    this.client = new OpenAI({ apiKey: config.openai.apiKey });
    this.model = config.openai.model;
    console.log(`[LLM] Initialized with model: ${this.model}`);
  }

  /**
   * Stream a chat completion, invoking onChunk for every token delta and
   * once more with done=true after the stream closes.
   *
   * Returns the full assembled response string so the caller can persist it.
   */
  async streamCompletion(options: LLMStreamOptions): Promise<string> {
    const { messages, onChunk, onError } = options;

    // Prepend system prompt if the caller hasn't included one
    const hasSystem = messages.some((m) => m.role === 'system');
    const fullMessages: LLMMessage[] = hasSystem
      ? messages
      : [{ role: 'system', content: config.openai.systemPrompt }, ...messages];

    let fullResponse = '';

    try {
      const stream = await this.client.chat.completions.create({
        model: this.model,
        messages: fullMessages,
        max_tokens: config.openai.maxTokens,
        temperature: config.openai.temperature,
        stream: true,
      });

      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta?.content ?? '';
        if (delta) {
          fullResponse += delta;
          onChunk({ delta, done: false });
        }

        const finishReason = chunk.choices[0]?.finish_reason;
        if (finishReason) {
          // Stream finished — signal completion
          onChunk({ delta: '', done: true });
          break;
        }
      }
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      console.error('[LLM] Stream error:', error.message);
      onError(error);
    }

    return fullResponse;
  }
}
