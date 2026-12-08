-- Luna · Migration August 2026, for a `runs` table created before this date.
--
-- Fixes two things found while analysing the first-year cohort:
--   1. `play` was VARCHAR(255) and the collector cut the value to 255 characters as well,
--      so participants who picked many genres silently lost the end of their list.
--   2. The clean per-pole vector (`coreTotals`, the eight dimension trials only) was never
--      stored at all. Only `totals` reached the database, and `totals` also contains the two
--      summit trials, so it is not a valid pole-strength measure.
--
-- ORDER MATTERS. Run this file FIRST, then upload collect.php. The collector
-- writes `core_totals`; against the old table every insert would fail.
--
-- Import via phpMyAdmin (your database > Import) or the mysql client.
-- Nothing here deletes or rewrites existing rows.

-- 1 ────────────────────────────────────────────────────────────────────────────
-- Widen the two genre columns. TEXT holds 65,535 bytes; a full 14-genre list is
-- about 300 characters, so this has enormous headroom.
-- Safe to run twice: MODIFY to a type the column already has is a no-op.
-- Note this drops the old `DEFAULT ''`. That is required (MySQL < 8.0.13 cannot give TEXT a
-- default) and harmless, because the collector always supplies a value for both columns.
ALTER TABLE runs
  MODIFY play           TEXT NULL,
  MODIFY preferred_play TEXT NULL;

-- 2 ────────────────────────────────────────────────────────────────────────────
-- Add the clean vector. NULL for every existing row: it was never collected and
-- cannot be reconstructed from what is stored, because `responses` holds the choices
-- but the summit contribution is folded into `totals` irreversibly.
-- (Strictly it IS reconstructible by replaying `responses` through the scoring rules.
--  If you want the history back, do that offline in Python rather than in SQL.)
-- MySQL has no `ADD COLUMN IF NOT EXISTS`, so re-running a plain ALTER would fail with
-- "Duplicate column name". This guard makes the step safe to run twice on both MySQL and
-- MariaDB, which matters because you may not know which one the host runs.
SET @sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'runs' AND COLUMN_NAME = 'core_totals') = 0,
  'ALTER TABLE runs ADD COLUMN core_totals JSON NULL AFTER totals',
  'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

-- 3 ────────────────────────────────────────────────────────────────────────────
-- Optional, only if `SHOW CREATE TABLE runs` does not already say utf8mb4. The table
-- shipped as utf8mb4 and the collector connects with charset=utf8mb4, so this should
-- be a no-op. It is here because a cp1252 export in August briefly suggested otherwise;
-- that turned out to be the export setting in phpMyAdmin, not the database.
-- ALTER TABLE runs CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 4 ────────────────────────────────────────────────────────────────────────────
-- Verification. After running the two ALTERs above, these should return what the
-- comments say.

-- play and preferred_play should both read `text`; core_totals should simply exist. Its
-- DATA_TYPE reads `json` on MySQL and `longtext` on MariaDB (MariaDB maps JSON to LONGTEXT
-- with a CHECK constraint) — both are correct, only the column's presence matters:
--   SELECT COLUMN_NAME, DATA_TYPE, CHARACTER_MAXIMUM_LENGTH
--     FROM information_schema.COLUMNS
--    WHERE TABLE_NAME = 'runs' AND COLUMN_NAME IN ('play','preferred_play','core_totals');

-- No row should sit at exactly 255 any more once new runs come in. Existing rows that
-- were truncated stay truncated; this identifies them so they can be excluded from any
-- genre analysis:
--   SELECT id, received_at, CHAR_LENGTH(play) AS n
--     FROM runs WHERE CHAR_LENGTH(play) = 255 ORDER BY id;

-- After the next event, confirm the collector is filling the new column:
--   SELECT COUNT(*) AS with_core FROM runs WHERE core_totals IS NOT NULL;
