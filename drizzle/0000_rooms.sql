CREATE TABLE rooms (code TEXT PRIMARY KEY NOT NULL, body TEXT NOT NULL, rev INTEGER NOT NULL, expires INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX rooms_expiry ON rooms (expires);
