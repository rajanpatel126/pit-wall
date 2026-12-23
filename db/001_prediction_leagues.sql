CREATE TABLE IF NOT EXISTS pw_sessions (
  token_hash text PRIMARY KEY CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS pw_leagues (
  id uuid PRIMARY KEY,
  name varchar(60) NOT NULL CHECK (length(trim(name)) > 0),
  season integer NOT NULL CHECK (season BETWEEN 1950 AND 2200),
  owner_hash text NOT NULL REFERENCES pw_sessions(token_hash),
  invite_hash text NOT NULL UNIQUE CHECK (invite_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS pw_members (
  id uuid PRIMARY KEY,
  league_id uuid NOT NULL REFERENCES pw_leagues(id) ON DELETE CASCADE,
  session_hash text NOT NULL REFERENCES pw_sessions(token_hash),
  display_name varchar(40) NOT NULL CHECK (length(trim(display_name)) > 0),
  joined_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (league_id, session_hash),
  UNIQUE (league_id, id)
);
CREATE INDEX IF NOT EXISTS pw_members_session_idx ON pw_members(session_hash);

CREATE TABLE IF NOT EXISTS pw_rounds (
  league_id uuid NOT NULL REFERENCES pw_leagues(id) ON DELETE CASCADE,
  round integer NOT NULL CHECK (round BETWEEN 1 AND 99),
  lock_at timestamptz NOT NULL,
  PRIMARY KEY (league_id, round)
);

CREATE TABLE IF NOT EXISTS pw_predictions (
  league_id uuid NOT NULL,
  member_id uuid NOT NULL,
  round integer NOT NULL,
  first_code varchar(3) NOT NULL CHECK (first_code ~ '^[A-Z]{3}$'),
  second_code varchar(3) NOT NULL CHECK (second_code ~ '^[A-Z]{3}$'),
  third_code varchar(3) NOT NULL CHECK (third_code ~ '^[A-Z]{3}$'),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (league_id, member_id, round),
  FOREIGN KEY (league_id, member_id) REFERENCES pw_members(league_id, id) ON DELETE CASCADE,
  FOREIGN KEY (league_id, round) REFERENCES pw_rounds(league_id, round) ON DELETE CASCADE,
  CHECK (first_code <> second_code AND first_code <> third_code AND second_code <> third_code)
);

CREATE TABLE IF NOT EXISTS pw_rate_limits (
  bucket text NOT NULL CHECK (bucket ~ '^[0-9a-f]{64}$'),
  window_start timestamptz NOT NULL,
  actions integer NOT NULL CHECK (actions > 0),
  PRIMARY KEY (bucket, window_start)
);
CREATE INDEX IF NOT EXISTS pw_rate_window_idx ON pw_rate_limits(window_start);
