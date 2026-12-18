-- ============================================================
-- 040_gamification.sql
--
-- XP, streaks, tiered badges, weekly challenges and an opt-in leaderboard.
--
-- Design rules (see src/lib/gamification.ts, which holds the numbers):
--   * One ledger. xp_events is the only place XP lives. Total XP, streaks,
--     badge progress and challenge progress are all DERIVED from it, so they
--     can never drift out of step with each other.
--   * Idempotent by construction. Every award carries a dedupe_key and
--     UNIQUE (user_id, dedupe_key) makes a retry, a double-tap or a replayed
--     request a no-op rather than a second award.
--   * Written only by the server. There are NO insert/update/delete policies
--     for authenticated users: every write goes through the service role after
--     the API route has checked the action really happened. A browser cannot
--     mint XP.
--   * No XP is ever awarded for taking a supplement (enforced in the API, which
--     refuses the 'supplement' category). Points for ingesting something would
--     reward unsafe cumulative dosing.
--   * The leaderboard is opt-in and shows a chosen nickname and XP only. No
--     name, symptoms, heritage or anything else. A person who has not opted in
--     is invisible to everyone else.
--
-- Account erasure: every table cascades from profiles(id), so deleting an
-- account deletes its gamification data (contrast content_module_revisions).
-- ============================================================

-- ─── gamification_profiles ──────────────────────────────────────────────────

CREATE TABLE gamification_profiles (
  user_id             UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  nickname            TEXT,
  leaderboard_opt_in  BOOLEAN NOT NULL DEFAULT FALSE,
  -- Her avatar's look (skin, hair, outfit colour, accessory). Validated against
  -- a closed set of options by the API (src/lib/avatar.ts), never free text.
  -- Private: nothing in the leaderboard exposes it.
  avatar              JSONB,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT gamification_avatar_is_object
    CHECK (avatar IS NULL OR jsonb_typeof(avatar) = 'object'),

  CONSTRAINT gamification_nickname_format
    CHECK (nickname IS NULL OR nickname ~ '^[A-Za-z0-9][A-Za-z0-9 _-]{1,18}[A-Za-z0-9]$'),
  -- Opting in without a nickname would publish an empty row.
  CONSTRAINT gamification_opt_in_needs_nickname
    CHECK (NOT leaderboard_opt_in OR nickname IS NOT NULL)
);

-- Case-insensitive uniqueness so "Rose" and "rose" cannot both exist.
CREATE UNIQUE INDEX idx_gamification_nickname_unique
  ON gamification_profiles (LOWER(nickname))
  WHERE nickname IS NOT NULL;

CREATE TRIGGER gamification_profiles_updated_at
  BEFORE UPDATE ON gamification_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

ALTER TABLE gamification_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own gamification profile"
  ON gamification_profiles FOR SELECT
  USING (auth.uid() = user_id);

-- ─── xp_events (the ledger) ─────────────────────────────────────────────────

CREATE TABLE xp_events (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  action      TEXT NOT NULL CHECK (action IN (
                'daily_open', 'checkin', 'plan_tick', 'full_circle', 'journal',
                'article_complete', 'challenge_complete', 'streak_milestone',
                'freeze_used', 'referral_joined', 'referral_subscribed'
              )),
  -- Only plan_tick carries a category. 'supplement' is deliberately not allowed.
  category    TEXT CHECK (category IN ('diet', 'lifestyle', 'mindset')),
  xp          INTEGER NOT NULL CHECK (xp >= 0),
  -- The user's own calendar day (not UTC) — see localCalendarDate() in
  -- checkin-schema.ts for why a daily record must never use the UTC date.
  local_date  DATE NOT NULL,
  dedupe_key  TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT xp_events_one_per_key UNIQUE (user_id, dedupe_key)
);

CREATE INDEX idx_xp_events_user_date ON xp_events (user_id, local_date);
CREATE INDEX idx_xp_events_date ON xp_events (local_date);

ALTER TABLE xp_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own xp events"
  ON xp_events FOR SELECT
  USING (auth.uid() = user_id);

-- ─── plan_item_logs (the daily plan / diet tracker) ─────────────────────────
-- "I did this plan card today." One row per card per day. Supplements are
-- excluded by the CHECK, not just by the API.

CREATE TABLE plan_item_logs (
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  rec_id      TEXT NOT NULL,
  category    TEXT NOT NULL CHECK (category IN ('diet', 'lifestyle', 'mindset')),
  log_date    DATE NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, rec_id, log_date)
);

CREATE INDEX idx_plan_item_logs_user_date ON plan_item_logs (user_id, log_date);

ALTER TABLE plan_item_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own plan item logs"
  ON plan_item_logs FOR SELECT
  USING (auth.uid() = user_id);

-- ─── user_badges ────────────────────────────────────────────────────────────
-- Records WHEN each tier was first earned so the UI can celebrate it once.
-- Badge eligibility is recomputed from the ledger; this table is the "already
-- shown" memory, not the source of truth.

CREATE TABLE user_badges (
  user_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  badge_key  TEXT NOT NULL,
  tier       TEXT NOT NULL CHECK (tier IN ('bronze', 'silver', 'gold', 'platinum')),
  earned_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, badge_key, tier)
);

ALTER TABLE user_badges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own badges"
  ON user_badges FOR SELECT
  USING (auth.uid() = user_id);

-- ─── award_xp ───────────────────────────────────────────────────────────────
-- Atomic, idempotent award. Returns the XP actually granted: 0 when the
-- dedupe_key already exists or a cap has been reached.
--
-- The advisory lock serialises one user's awards so two simultaneous requests
-- cannot both read "under the cap" and both insert past it.

CREATE OR REPLACE FUNCTION award_xp(
  p_user          UUID,
  p_action        TEXT,
  p_category      TEXT,
  p_xp            INTEGER,
  p_local_date    DATE,
  p_dedupe_key    TEXT,
  p_daily_cap     INTEGER DEFAULT NULL,   -- max XP per (action, category) per local_date
  p_lifetime_cap  INTEGER DEFAULT NULL    -- max number of events of this action, ever
) RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_day_total INTEGER;
  v_count     INTEGER;
  v_inserted  INTEGER;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(p_user::text, 40));

  IF p_daily_cap IS NOT NULL THEN
    SELECT COALESCE(SUM(xp), 0) INTO v_day_total
      FROM xp_events
     WHERE user_id = p_user
       AND action = p_action
       AND category IS NOT DISTINCT FROM p_category
       AND local_date = p_local_date;
    IF v_day_total + p_xp > p_daily_cap THEN
      RETURN 0;
    END IF;
  END IF;

  IF p_lifetime_cap IS NOT NULL THEN
    SELECT COUNT(*) INTO v_count
      FROM xp_events
     WHERE user_id = p_user AND action = p_action;
    IF v_count >= p_lifetime_cap THEN
      RETURN 0;
    END IF;
  END IF;

  INSERT INTO xp_events (user_id, action, category, xp, local_date, dedupe_key)
  VALUES (p_user, p_action, p_category, p_xp, p_local_date, p_dedupe_key)
  ON CONFLICT (user_id, dedupe_key) DO NOTHING;

  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  RETURN CASE WHEN v_inserted = 1 THEN p_xp ELSE 0 END;
END;
$$;

REVOKE ALL ON FUNCTION award_xp(UUID, TEXT, TEXT, INTEGER, DATE, TEXT, INTEGER, INTEGER)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION award_xp(UUID, TEXT, TEXT, INTEGER, DATE, TEXT, INTEGER, INTEGER)
  TO service_role;

-- ─── gamification_snapshot ──────────────────────────────────────────────────
-- Everything the rules engine needs in ONE round trip, as aggregates, so the
-- cost does not grow with a year of history.

CREATE OR REPLACE FUNCTION gamification_snapshot(p_user UUID, p_week_start DATE)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'total_xp',
      (SELECT COALESCE(SUM(xp), 0) FROM xp_events WHERE user_id = p_user),
    'week_xp',
      (SELECT COALESCE(SUM(xp), 0) FROM xp_events
        WHERE user_id = p_user
          AND local_date >= p_week_start AND local_date < p_week_start + 7),
    -- Per-category points from ticking plan cards: diet = Nutras,
    -- mindset = Aura points, lifestyle = Vitality points.
    'category_xp',
      (SELECT COALESCE(jsonb_agg(jsonb_build_object('category', category, 'xp', s)), '[]'::jsonb)
         FROM (SELECT category, SUM(xp) AS s FROM xp_events
                WHERE user_id = p_user AND action = 'plan_tick'
                GROUP BY category) pc),
    'dates',
      (SELECT COALESCE(jsonb_agg(d ORDER BY d), '[]'::jsonb)
         FROM (SELECT DISTINCT local_date::text AS d FROM xp_events
                WHERE user_id = p_user
                  AND local_date >= CURRENT_DATE - 800) x),
    'counts',
      (SELECT COALESCE(jsonb_agg(jsonb_build_object(
                'action', action, 'category', category, 'n', n)), '[]'::jsonb)
         FROM (SELECT action, category, COUNT(*) AS n FROM xp_events
                WHERE user_id = p_user GROUP BY action, category) c),
    -- Which streak milestones have already paid out (and so which rest days
    -- were granted): the keys look like 'streak:7'.
    'milestone_keys',
      (SELECT COALESCE(jsonb_agg(dedupe_key), '[]'::jsonb)
         FROM xp_events WHERE user_id = p_user AND action = 'streak_milestone'),
    'week',
      (SELECT COALESCE(jsonb_agg(jsonb_build_object(
                'action', action, 'category', category,
                'local_date', local_date::text, 'dedupe_key', dedupe_key)), '[]'::jsonb)
         FROM xp_events
        WHERE user_id = p_user
          AND local_date >= p_week_start AND local_date < p_week_start + 7)
  );
$$;

REVOKE ALL ON FUNCTION gamification_snapshot(UUID, DATE) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION gamification_snapshot(UUID, DATE) TO service_role;

-- ─── leaderboard ────────────────────────────────────────────────────────────
-- Opted-in users only, nickname + XP only. Returns the top N plus the caller's
-- own row (if she has opted in) so she can see where she sits even outside the
-- top. SECURITY DEFINER because xp_events is RLS-locked to its owner; the
-- function itself is the only door, and it exposes nothing but nickname/XP.

CREATE OR REPLACE FUNCTION gamification_leaderboard(
  p_scope       TEXT,        -- 'week' | 'all'
  p_week_start  DATE,
  p_limit       INTEGER DEFAULT 20
) RETURNS TABLE (rank BIGINT, nickname TEXT, xp BIGINT, is_me BOOLEAN)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH totals AS (
    SELECT gp.user_id, gp.nickname, SUM(e.xp)::BIGINT AS xp
      FROM gamification_profiles gp
      JOIN xp_events e ON e.user_id = gp.user_id
     WHERE gp.leaderboard_opt_in
       AND gp.nickname IS NOT NULL
       AND (p_scope = 'all'
            OR (e.local_date >= p_week_start AND e.local_date < p_week_start + 7))
     GROUP BY gp.user_id, gp.nickname
    HAVING SUM(e.xp) > 0
  ),
  ranked AS (
    SELECT user_id, nickname, xp,
           RANK() OVER (ORDER BY xp DESC) AS rank
      FROM totals
  )
  SELECT r.rank, r.nickname, r.xp, (r.user_id = auth.uid()) AS is_me
    FROM ranked r
   WHERE r.rank <= LEAST(GREATEST(p_limit, 1), 50)
      OR r.user_id = auth.uid()
   ORDER BY r.rank, r.nickname;
$$;

REVOKE ALL ON FUNCTION gamification_leaderboard(TEXT, DATE, INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION gamification_leaderboard(TEXT, DATE, INTEGER) TO authenticated;
