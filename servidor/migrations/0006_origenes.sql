CREATE TABLE arrival (
  day TEXT NOT NULL,
  link TEXT NOT NULL,
  n INTEGER NOT NULL,
  PRIMARY KEY (day, link)
);
CREATE INDEX arrival_link ON arrival (link);
CREATE TABLE origin (
  user_id TEXT PRIMARY KEY NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  link TEXT NOT NULL
);
