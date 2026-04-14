export interface LLMMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface StreamChunk {
  delta: string;
  done: boolean;
}

export interface LLMStreamOptions {
  messages: LLMMessage[];
  onChunk: (chunk: StreamChunk) => void;
  onError: (err: Error) => void;
}
