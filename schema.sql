CREATE TABLE IF NOT EXISTS items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL DEFAULT 'inspiration',   -- 'inspiration' | 'mine'
  kind TEXT NOT NULL DEFAULT 'section',       -- 'section' | 'site'
  category TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL DEFAULT '',
  industry TEXT NOT NULL DEFAULT '',
  tags TEXT NOT NULL DEFAULT '[]',            -- JSON array
  what TEXT NOT NULL DEFAULT '',
  use_when TEXT NOT NULL DEFAULT '',
  likes TEXT NOT NULL DEFAULT '',
  added TEXT NOT NULL,
  img_w INTEGER, img_h INTEGER,
  img_v INTEGER NOT NULL DEFAULT 0            -- bumps when the image changes (cache busting); 0 = no image
);
CREATE TABLE IF NOT EXISTS images (item_id INTEGER PRIMARY KEY, mime TEXT NOT NULL, data BLOB NOT NULL);
CREATE TABLE IF NOT EXISTS categories (kind TEXT NOT NULL, name TEXT NOT NULL, PRIMARY KEY (kind, name));
CREATE TABLE IF NOT EXISTS login_fails (ip TEXT NOT NULL, at INTEGER NOT NULL);
