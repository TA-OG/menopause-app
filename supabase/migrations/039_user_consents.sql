-- ============================================================
-- 039_user_consents.sql
--
-- A queryable record of what each person agreed to at sign-up.
--
-- Before this, the sign-up page collected three tick-boxes (terms + privacy,
-- processing of health data, optional marketing) and kept them nowhere that
-- could be queried: Google sign-up saved nothing, and email sign-up left the
-- flags in auth.users.raw_user_meta_data only. For an app that processes
-- health data, "she ticked the box" needs to be provable: which statement, for
-- which version of the documents, when, and by which route.
--
-- One row per (person, consent, document version). Written only by the server
-- (service role) after sign-in; people can read their own rows but never
-- insert or edit them, so a record cannot be forged from the browser.
--
-- document_version is the "Last updated" date of the Terms and Privacy Policy
-- the person saw (src/lib/consent.ts LEGAL_VERSION). A later version creates a
-- new row rather than overwriting, so earlier agreements stay on record.
--
-- FK to auth.users ON DELETE CASCADE: consent records are personal data and go
-- when the account is erased (contrast content_module_revisions, which is
-- deliberately FK-free because it is an editorial audit log).
-- ============================================================

CREATE TABLE user_consents (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  consent_type     TEXT NOT NULL
                     CHECK (consent_type IN ('terms_and_privacy', 'health_data_processing', 'marketing_email')),
  granted          BOOLEAN NOT NULL,
  document_version TEXT NOT NULL CHECK (document_version ~ '^\d{4}-\d{2}-\d{2}$'),
  source           TEXT NOT NULL CHECK (source IN ('sign_up_email', 'sign_up_google', 'in_app_banner')),
  recorded_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, consent_type, document_version)
);

ALTER TABLE user_consents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own consents"
  ON user_consents FOR SELECT
  USING (auth.uid() = user_id);

-- in_app_banner: an existing account agreeing to updated documents after sign-in.
-- No INSERT / UPDATE / DELETE policies: only the service role writes.
