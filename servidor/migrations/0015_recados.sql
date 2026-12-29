CREATE TABLE recado (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  text TEXT NOT NULL,
  caudillo TEXT NOT NULL,
  version TEXT NOT NULL,
  device TEXT NOT NULL,
  at INTEGER NOT NULL,
  seen INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX recado_user ON recado (user_id, at);
CREATE INDEX recado_seen ON recado (seen, id);
CREATE TABLE cartero (
  user_id TEXT PRIMARY KEY NOT NULL REFERENCES "user"(id) ON DELETE CASCADE
);
INSERT INTO cartero (user_id) SELECT id FROM "user" WHERE username = 'lector_85e23a';
