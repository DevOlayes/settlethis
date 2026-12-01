CREATE TABLE IF NOT EXISTS email_campaign_contacts (
  email TEXT PRIMARY KEY,
  first_name TEXT,
  last_name TEXT,
  unsubscribed INTEGER NOT NULL DEFAULT 0 CHECK(unsubscribed IN (0,1)),
  source TEXT NOT NULL DEFAULT 'admin_import',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_email_campaign_contacts_active ON email_campaign_contacts(unsubscribed,email);