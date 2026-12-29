CREATE TABLE trace (
  day TEXT NOT NULL,
  text TEXT NOT NULL,
  version TEXT NOT NULL,
  scene TEXT NOT NULL,
  spot TEXT NOT NULL,
  browser TEXT NOT NULL,
  n INTEGER NOT NULL,
  last INTEGER NOT NULL,
  PRIMARY KEY (day, text, version, scene, spot, browser)
);
