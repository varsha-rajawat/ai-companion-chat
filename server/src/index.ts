import { config } from './config';
import { getPool, closePool } from './db/database';
import { SessionRepository } from './db/SessionRepository';
import { OpenAIService } from './llm/OpenAIService';
import { ConversationService } from './conversation/ConversationService';
import { WebSocketServer } from './websocket/WebSocketServer';

async function bootstrap(): Promise<void> {
  console.log(`[App] Starting in ${config.server.nodeEnv} mode...`);

  // Verify DB connectivity at startup
  try {
    await getPool().query('SELECT 1');
    console.log('[App] Database connection verified');
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('[App] Cannot connect to database:', msg);
    process.exit(1);
  }

  // Wire up the dependency graph
  const sessionRepo = new SessionRepository();
  const llmService = new OpenAIService();
  const conversationService = new ConversationService(sessionRepo, llmService);

  // Start the WebSocket server
  const wsServer = new WebSocketServer(config.server.port, conversationService);

  // Graceful shutdown
  const shutdown = async (signal: string): Promise<void> => {
    console.log(`\n[App] Received ${signal}, shutting down gracefully...`);
    wsServer.close();
    await closePool();
    process.exit(0);
  };

  process.on('SIGINT',  () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));

  console.log(`[App] Ready — WebSocket server on port ${config.server.port}`);
}

bootstrap().catch((err) => {
  console.error('[App] Fatal startup error:', err);
  process.exit(1);
});
