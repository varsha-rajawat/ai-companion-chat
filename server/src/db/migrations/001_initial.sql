-- Migration 001: Initial schema
-- Creates sessions and messages tables for conversation persistence

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Sessions table: tracks conversation sessions
CREATE TABLE IF NOT EXISTS sessions (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  title       TEXT        NOT NULL DEFAULT 'New Conversation',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Messages table: persists every turn of a conversation
CREATE TABLE IF NOT EXISTS messages (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id  UUID        NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  role        VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content     TEXT        NOT NULL,
  token_count INT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for fast session-scoped lookups
CREATE INDEX IF NOT EXISTS idx_messages_session_id    ON messages (session_id);
CREATE INDEX IF NOT EXISTS idx_messages_session_order ON messages (session_id, created_at ASC);

-- Automatically update sessions.updated_at when a new message is inserted
CREATE OR REPLACE FUNCTION update_session_timestamp()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  UPDATE sessions SET updated_at = NOW() WHERE id = NEW.session_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_update_session_timestamp ON messages;
CREATE TRIGGER trg_update_session_timestamp
  AFTER INSERT ON messages
  FOR EACH ROW EXECUTE FUNCTION update_session_timestamp();
