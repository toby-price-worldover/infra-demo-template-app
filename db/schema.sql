-- notes table
-- Run this once after first deploy via: npm run migrate:dev
--
-- The RDS Data API executes one statement per call, so keep each migration
-- in a separate file or separate statement if you add more tables later.

CREATE TABLE IF NOT EXISTS notes (
  id         SERIAL       PRIMARY KEY,
  text       TEXT         NOT NULL,
  created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
