-- Expand Monetag's persisted placement allowlist to include both Football Runner rewards.
-- Rebuild the table because SQLite cannot alter an existing CHECK constraint in place.
DROP INDEX IF EXISTS idx_ad_reward_user_created;
DROP INDEX IF EXISTS idx_ad_reward_claims_user_status;

ALTER TABLE ad_reward_events RENAME TO ad_reward_events_legacy;

CREATE TABLE ad_reward_events_new (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  provider_event_id TEXT NOT NULL UNIQUE,
  telegram_user_id TEXT NOT NULL REFERENCES telegram_users(telegram_user_id),
  placement TEXT NOT NULL CHECK (placement IN ('home_ct','tasks_sethis','runner_lobby_gt','runner_run_sethis')),
  reward_token TEXT NOT NULL CHECK (reward_token IN ('CT','SETHIS')),
  reward_amount INTEGER NOT NULL CHECK (reward_amount > 0),
  event_type TEXT NOT NULL,
  zone_id TEXT,
  estimated_price TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  claim_status TEXT NOT NULL DEFAULT 'claimed' CHECK (claim_status IN ('pending','claimed')),
  claimed_at TEXT
);

INSERT INTO ad_reward_events_new (
  id, provider, provider_event_id, telegram_user_id, placement,
  reward_token, reward_amount, event_type, zone_id, estimated_price,
  created_at, claim_status, claimed_at
)
SELECT
  id, provider, provider_event_id, telegram_user_id, placement,
  reward_token, reward_amount, event_type, zone_id, estimated_price,
  created_at, claim_status, claimed_at
FROM ad_reward_events_legacy;

DROP TABLE ad_reward_events_legacy;
ALTER TABLE ad_reward_events_new RENAME TO ad_reward_events;

CREATE INDEX idx_ad_reward_user_created
  ON ad_reward_events(telegram_user_id, created_at DESC);
CREATE INDEX idx_ad_reward_claims_user_status
  ON ad_reward_events(telegram_user_id, claim_status, created_at DESC);
