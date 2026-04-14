export interface ConversationContext {
  sessionId: string;
  userMessage: string;
}

export interface ConversationResult {
  sessionId: string;
  fullResponse: string;
}

/** Callbacks the WebSocket layer passes in to receive streamed output */
export interface StreamCallbacks {
  onChunk: (delta: string) => void;
  onDone: (result: ConversationResult) => void;
  onError: (err: Error) => void;
}
