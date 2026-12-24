-- Store the member's Discord username separately from the display name.
-- The username is the account's public handle (/@username): it is stable,
-- unique and recognisable, while the display name can be changed freely.
ALTER TABLE discord_links ADD COLUMN username TEXT NOT NULL DEFAULT '';

-- Existing links wrote the username into users.name when they were created,
-- so use that as the backfill. Rows that never had one stay empty until the
-- member refreshes their Discord link (which now writes this column).
UPDATE discord_links
SET username = COALESCE((SELECT name FROM users WHERE users.uid = discord_links.site_uid), '')
WHERE username = ''
  AND COALESCE((SELECT name FROM users WHERE users.uid = discord_links.site_uid), '') <> '';

CREATE INDEX IF NOT EXISTS idx_discord_links_username ON discord_links(username);
