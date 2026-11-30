-- Store Monetag's confirmed server callbacks independently from reward credits.
-- One ad show can produce both impression and click callbacks, and callbacks may retry.
CREATE TABLE monetag_postback_events (
  id TEXT PRIMARY KEY,
  provider_event_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  reward_event_type TEXT NOT NULL,
  ymid TEXT NOT NULL,
  zone_id TEXT,
  sub_zone_id TEXT,
  request_var TEXT,
  telegram_user_id TEXT,
  estimated_price TEXT,
  processing_status TEXT NOT NULL DEFAULT 'received'
    CHECK (processing_status IN ('received','credited','duplicate','non_valued','ignored','rejected','error')),
  rejection_reason TEXT,
  received_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_monetag_postbacks_received
  ON monetag_postback_events(received_at DESC);
CREATE INDEX idx_monetag_postbacks_ymid
  ON monetag_postback_events(ymid, received_at DESC);
CREATE INDEX idx_monetag_postbacks_placement
  ON monetag_postback_events(request_var, received_at DESC);
