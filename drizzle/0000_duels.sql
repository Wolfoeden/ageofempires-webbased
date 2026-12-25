CREATE TABLE duels (
  room TEXT PRIMARY KEY,
  blue TEXT NOT NULL,
  red TEXT,
  created INTEGER NOT NULL,
  started INTEGER,
  state TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 0,
  blue_seq INTEGER NOT NULL DEFAULT 0,
  red_seq INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE INDEX duels_created ON duels(created);
