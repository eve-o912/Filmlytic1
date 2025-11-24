-- Extend voting_sessions with event-level metadata and control flags
ALTER TABLE IF EXISTS voting_sessions
ADD COLUMN IF NOT EXISTS category TEXT,
ADD COLUMN IF NOT EXISTS vote_mode TEXT,
ADD COLUMN IF NOT EXISTS number_of_items INTEGER,
ADD COLUMN IF NOT EXISTS number_of_choices INTEGER,
ADD COLUMN IF NOT EXISTS number_of_winners INTEGER,
ADD COLUMN IF NOT EXISTS event_start TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS event_end TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS settings JSONB DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS blockchain_anchor TEXT;

-- Track blockchain transaction hash per vote for auditability
ALTER TABLE IF EXISTS votes
ADD COLUMN IF NOT EXISTS blockchain_tx_hash TEXT,
ADD COLUMN IF NOT EXISTS vote_rank INTEGER;

-- Track when a voter code was redeemed or revoked
ALTER TABLE IF EXISTS voters
ADD COLUMN IF NOT EXISTS code_redeemed_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS revoked BOOLEAN DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_voting_sessions_status ON voting_sessions(status);
CREATE INDEX IF NOT EXISTS idx_votes_blockchain_hash ON votes(blockchain_tx_hash);

