CREATE TABLE IF NOT EXISTS community_links (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL CHECK(length(trim(label)) BETWEEN 2 AND 100),
  description TEXT NOT NULL DEFAULT '' CHECK(length(description)<=300),
  destination_url TEXT NOT NULL CHECK(length(trim(destination_url)) BETWEEN 8 AND 500),
  active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)),
  sort_order INTEGER NOT NULL DEFAULT 100,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_community_links_active_sort
  ON community_links(active,sort_order,label);
