/**
 * Simple migration runner.
 * Run with: npm run db:migrate
 */
import fs from 'fs';
import path from 'path';
import { query, closePool } from './database';

async function runMigrations(): Promise<void> {
  console.log('[Migrate] Starting database migrations...');

  // Create migrations tracking table if it doesn't exist
  await query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id         SERIAL      PRIMARY KEY,
      filename   TEXT        NOT NULL UNIQUE,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  const migrationsDir = path.join(__dirname, 'migrations');
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  for (const file of files) {
    const { rows } = await query<{ filename: string }>(
      'SELECT filename FROM schema_migrations WHERE filename = $1',
      [file]
    );

    if (rows.length > 0) {
      console.log(`[Migrate] Already applied: ${file}`);
      continue;
    }

    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    console.log(`[Migrate] Applying: ${file}`);
    await query(sql);
    await query('INSERT INTO schema_migrations (filename) VALUES ($1)', [file]);
    console.log(`[Migrate] ✓ Applied: ${file}`);
  }

  console.log('[Migrate] All migrations complete.');
  await closePool();
}

runMigrations().catch((err) => {
  console.error('[Migrate] Failed:', err);
  process.exit(1);
});
