-- Song-comment notifications get their own opt-out, like comment replies.
-- DEFAULT 1 keeps existing members' behaviour unchanged; existing rows read
-- as enabled through notificationPrefs()'s defaults.
ALTER TABLE user_notification_prefs ADD COLUMN song_comments INTEGER NOT NULL DEFAULT 1;
