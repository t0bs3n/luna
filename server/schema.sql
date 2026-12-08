-- Luna · anonymous run collector: the `runs` table.
-- Import into an existing MySQL or MariaDB database (phpMyAdmin > your database > Import, or
--   mysql -u USER -p DBNAME < schema.sql).
--
-- ANONYMITY: deliberately no column for an IP address, user agent, cookie, email or any identifier.

CREATE TABLE IF NOT EXISTS runs (
  id              INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  client_id       VARCHAR(40)   NULL,                                -- per-run random id from the app; dedupes re-sent runs
  received_at     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,  -- server clock
  client_ts       VARCHAR(40)   NOT NULL DEFAULT '',                 -- device clock, ISO 8601
  app_version     VARCHAR(40)   NOT NULL DEFAULT '',
  event           VARCHAR(120)  NOT NULL DEFAULT '',                 -- historical waves only; the app no longer sends it
  primary_pole    VARCHAR(20)   NOT NULL DEFAULT '',
  secondary_pole  VARCHAR(20)   NOT NULL DEFAULT '',
  age_band        VARCHAR(30)   NOT NULL DEFAULT '',
  play            TEXT          NULL,                                -- genres played, "; "-separated
  preferred_play  TEXT          NULL,
  learning        VARCHAR(20)   NOT NULL DEFAULT '',
  deciding        VARCHAR(20)   NOT NULL DEFAULT '',
  creating        VARCHAR(20)   NOT NULL DEFAULT '',
  contributing    VARCHAR(20)   NOT NULL DEFAULT '',
  coping          VARCHAR(20)   NOT NULL DEFAULT '',
  communicating   VARCHAR(20)   NOT NULL DEFAULT '',
  collaborating   VARCHAR(20)   NOT NULL DEFAULT '',
  `leading`       VARCHAR(20)   NOT NULL DEFAULT '',                 -- backticks: LEADING is reserved
  consent_agreed  TINYINT(1)    NOT NULL DEFAULT 0,
  consent_ts      VARCHAR(40)   NOT NULL DEFAULT '',
  totals          JSON NULL,    -- raw pole totals INCLUDING the two summit trials; not a clean pole-strength vector
  core_totals     JSON NULL,    -- the eight dimension trials only; use THIS for pole strength (NULL before luna-1.11)
  responses       JSON NULL,    -- per-trial choices incl. latency_ms
  summary         JSON NULL,    -- what the result screen showed
  PRIMARY KEY (id),
  UNIQUE KEY uniq_client (client_id),
  KEY idx_event   (event),
  KEY idx_primary (primary_pole)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- A table created before August 2026: run migrations/2026-08_core_totals.sql once.
