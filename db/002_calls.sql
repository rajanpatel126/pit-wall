CREATE TABLE IF NOT EXISTS pw_name_reports (
  reporter uuid NOT NULL,
  target uuid NOT NULL REFERENCES pw_members(id) ON DELETE CASCADE,
  nickname varchar(40) NOT NULL,
  reported_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (reporter, target, nickname),
  CHECK (reporter <> target)
);
CREATE TABLE IF NOT EXISTS pw_calls (
  session_hash text NOT NULL REFERENCES pw_sessions(token_hash),
  slug varchar(80) NOT NULL,
  choice smallint NOT NULL CHECK (choice IN (0, 1)),
  answered_at timestamptz NOT NULL DEFAULT now(),
  revealed_at timestamptz,
  PRIMARY KEY (session_hash, slug)
);
CREATE INDEX IF NOT EXISTS pw_calls_slug_idx ON pw_calls(slug);
CREATE TABLE IF NOT EXISTS pw_challenges (
  id uuid PRIMARY KEY,
  slug varchar(80) NOT NULL,
  creator text NOT NULL,
  opponent text,
  created_at timestamptz NOT NULL DEFAULT now(),
  answered_at timestamptz,
  FOREIGN KEY (creator, slug) REFERENCES pw_calls(session_hash, slug),
  FOREIGN KEY (opponent, slug) REFERENCES pw_calls(session_hash, slug),
  CHECK (creator <> opponent)
);
CREATE INDEX IF NOT EXISTS pw_challenges_creator_idx ON pw_challenges(creator, slug);
CREATE INDEX IF NOT EXISTS pw_challenges_opponent_idx ON pw_challenges(opponent, slug);
CREATE TABLE IF NOT EXISTS pw_accounts (
  subject_hash text PRIMARY KEY,
  session_hash text NOT NULL UNIQUE REFERENCES pw_sessions(token_hash)
);
CREATE TABLE IF NOT EXISTS pw_logins (
  token_hash text PRIMARY KEY,
  subject_hash text NOT NULL REFERENCES pw_accounts(subject_hash),
  expires_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS pw_weekend_calls (
  session_hash text NOT NULL REFERENCES pw_sessions(token_hash),
  season integer NOT NULL,
  round integer NOT NULL,
  driver varchar(3) NOT NULL,
  podium boolean NOT NULL,
  answered_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (session_hash, season, round)
);
CREATE TABLE IF NOT EXISTS pw_weekend_visits (
  session_hash text NOT NULL REFERENCES pw_sessions(token_hash),
  season integer NOT NULL,
  round integer NOT NULL,
  PRIMARY KEY (session_hash, season, round)
);
DO $$
DECLARE
  app_role text;
BEGIN
  app_role := CASE current_database() WHEN 'production' THEN 'pw_production_app' WHEN 'local-dev' THEN 'pw_local_app' END;
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = app_role) THEN
    EXECUTE format('GRANT SELECT, INSERT, UPDATE ON public.pw_calls, public.pw_challenges, public.pw_logins TO %I', app_role);
    EXECUTE format('GRANT SELECT, INSERT ON public.pw_accounts, public.pw_weekend_calls, public.pw_weekend_visits, public.pw_name_reports TO %I', app_role);
  END IF;
END;
$$;
