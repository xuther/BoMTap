-- One row per browser per daily puzzle. rounds is JSON: [[start, end, guess, points], ...]
-- where start/end/guess are global verse indexes (see data/bom.js).
CREATE TABLE results (
  date       TEXT NOT NULL,
  version    TEXT NOT NULL,
  player     TEXT NOT NULL,
  total      INTEGER NOT NULL,
  rounds     TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (date, version, player)
) WITHOUT ROWID;
