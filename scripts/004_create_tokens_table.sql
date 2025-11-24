-- Create tokens table to manage event access codes
CREATE TABLE IF NOT EXISTS tokens (
  token_id TEXT PRIMARY KEY,
  event_id UUID NOT NULL REFERENCES voting_sessions(id) ON DELETE CASCADE,
  has_voted BOOLEAN NOT NULL DEFAULT FALSE,
  assigned_to TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  used_at TIMESTAMP WITH TIME ZONE,
  prefix TEXT,
  metadata JSONB DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_tokens_event_id ON tokens(event_id);
CREATE INDEX IF NOT EXISTS idx_tokens_has_voted ON tokens(has_voted);

