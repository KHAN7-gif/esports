CREATE TABLE IF NOT EXISTS tournament (id INTEGER PRIMARY KEY CHECK(id=1), rev INTEGER NOT NULL, payload TEXT NOT NULL);
INSERT OR IGNORE INTO tournament VALUES (1,0,'{"s":{},"order":{}}');
CREATE TABLE IF NOT EXISTS registrations (id TEXT PRIMARY KEY, name TEXT NOT NULL, team TEXT, created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS registration_created ON registrations(created);
