import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export const config = {
  server: {
    port: parseInt(process.env['PORT'] ?? '8080', 10),
    nodeEnv: process.env['NODE_ENV'] ?? 'development',
  },
  openai: {
    apiKey: requireEnv('OPENAI_API_KEY'),
    model: process.env['OPENAI_MODEL'] ?? 'gpt-4o',
    systemPrompt:
      process.env['SYSTEM_PROMPT'] ??
      'You are a helpful, empathetic AI companion. Engage in natural, thoughtful conversation. Remember context from earlier in the conversation.',
    maxTokens: parseInt(process.env['OPENAI_MAX_TOKENS'] ?? '1024', 10),
    temperature: parseFloat(process.env['OPENAI_TEMPERATURE'] ?? '0.7'),
  },
  db: {
    host: process.env['PGHOST'] ?? 'localhost',
    port: parseInt(process.env['PGPORT'] ?? '5432', 10),
    database: process.env['PGDATABASE'] ?? 'ai_companion',
    user: process.env['PGUSER'] ?? 'postgres',
    password: requireEnv('PGPASSWORD'),
    ssl: process.env['PGSSL'] === 'true',
    maxConnections: parseInt(process.env['PG_MAX_CONNECTIONS'] ?? '10', 10),
  },
  session: {
    maxHistoryMessages: parseInt(process.env['MAX_HISTORY_MESSAGES'] ?? '20', 10),
  },
} as const;
