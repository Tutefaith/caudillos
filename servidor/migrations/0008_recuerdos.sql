CREATE TABLE recuerdo (
  world TEXT NOT NULL,
  season INTEGER NOT NULL,
  user_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  faction INTEGER NOT NULL,
  place INTEGER NOT NULL,
  points INTEGER NOT NULL,
  towns INTEGER NOT NULL,
  cities INTEGER NOT NULL,
  hero INTEGER NOT NULL,
  PRIMARY KEY (world, season, user_id)
) WITHOUT ROWID;
CREATE INDEX recuerdo_user ON recuerdo (user_id);
