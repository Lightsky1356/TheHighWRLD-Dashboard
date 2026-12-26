-- 0068's column already exists in production, so complete its remaining work
-- and record it for Wrangler without repeating the backfill on later deploys.
UPDATE discord_links
SET username = COALESCE(
  (SELECT name FROM users WHERE users.uid = discord_links.site_uid),
  ''
)
WHERE username = ''
  AND COALESCE(
    (SELECT name FROM users WHERE users.uid = discord_links.site_uid),
    ''
  ) <> ''
  AND NOT EXISTS (
    SELECT 1 FROM d1_migrations
    WHERE name = '0068_discord_username.sql'
  );

CREATE INDEX IF NOT EXISTS idx_discord_links_username
  ON discord_links(username);

INSERT OR IGNORE INTO d1_migrations (name)
VALUES ('0068_discord_username.sql');
