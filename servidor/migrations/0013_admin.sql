CREATE TABLE admin (
  user_id TEXT PRIMARY KEY NOT NULL REFERENCES "user"(id) ON DELETE CASCADE
);
INSERT INTO admin (user_id) SELECT user_id FROM staff;
