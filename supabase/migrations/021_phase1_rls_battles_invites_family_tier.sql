-- Phase 1: tighten battle votes + invite redemption; align family tier with family-space RLS.

-- ── Recipes: pro OR legacy family tier sees family-space unpublished recipes ──
DROP POLICY IF EXISTS recipes_select ON recipes;
CREATE POLICY recipes_select ON recipes FOR SELECT USING (
  author_id = auth.uid()
  OR is_published = true
  OR EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND (tier IN ('pro', 'family') OR is_admin)
  )
);

-- ── Family tables (004 used tier = 'pro' only; 019 reintroduced 'family') ──
DROP POLICY IF EXISTS family_chat_read ON family_chat;
CREATE POLICY family_chat_read ON family_chat FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND (tier IN ('pro', 'family') OR is_admin))
);

DROP POLICY IF EXISTS family_chat_insert ON family_chat;
CREATE POLICY family_chat_insert ON family_chat FOR INSERT WITH CHECK (
  auth.uid() = user_id
  AND EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND (tier IN ('pro', 'family') OR is_admin))
);

DROP POLICY IF EXISTS family_cols_read ON family_collections;
CREATE POLICY family_cols_read ON family_collections FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND (tier IN ('pro', 'family') OR is_admin))
);

DROP POLICY IF EXISTS family_cols_insert ON family_collections;
CREATE POLICY family_cols_insert ON family_collections FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND (tier IN ('pro', 'family') OR is_admin))
);

DROP POLICY IF EXISTS family_col_recipes_read ON family_collection_recipes;
CREATE POLICY family_col_recipes_read ON family_collection_recipes FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND (tier IN ('pro', 'family') OR is_admin))
);

DROP POLICY IF EXISTS family_col_recipes_insert ON family_collection_recipes;
CREATE POLICY family_col_recipes_insert ON family_collection_recipes FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND (tier IN ('pro', 'family') OR is_admin))
);

DROP POLICY IF EXISTS family_shared_read ON family_shared_recipes;
CREATE POLICY family_shared_read ON family_shared_recipes FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND (tier IN ('pro', 'family') OR is_admin))
);

DROP POLICY IF EXISTS family_shared_insert ON family_shared_recipes;
CREATE POLICY family_shared_insert ON family_shared_recipes FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND (tier IN ('pro', 'family') OR is_admin))
);

-- ── Battle submissions: no unrestricted UPDATE; votes via RPC ──
DROP POLICY IF EXISTS "authenticated users can vote" ON battle_submissions;

CREATE POLICY battle_submissions_owner_update ON battle_submissions FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY battle_submissions_admin_delete ON battle_submissions FOR DELETE USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin)
);

CREATE OR REPLACE FUNCTION vote_battle_submission(submission_id uuid)
RETURNS uuid[]
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  owner uuid;
  cur uuid[];
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;

  SELECT bs.user_id, COALESCE(bs.votes, '{}')
  INTO owner, cur
  FROM battle_submissions bs
  WHERE bs.id = submission_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'not_found';
  END IF;

  IF uid = ANY (cur) THEN
    cur := array_remove(cur, uid);
  ELSE
    cur := array_append(cur, uid);
  END IF;

  UPDATE battle_submissions SET votes = cur WHERE id = submission_id;
  RETURN cur;
END;
$$;

REVOKE ALL ON FUNCTION vote_battle_submission(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION vote_battle_submission(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION vote_battle_submission(uuid) TO service_role;

-- ── Invite codes: remove world-readable SELECT; redeem via RPC ──
DROP POLICY IF EXISTS invite_codes_read_for_redeem ON invite_codes;
DROP POLICY IF EXISTS invite_codes_admin_all ON invite_codes;

CREATE POLICY invite_codes_admin_all ON invite_codes FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_admin))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_admin));

CREATE OR REPLACE FUNCTION redeem_family_invite_code(raw_code text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  normalized text := upper(trim(raw_code));
  rid uuid;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;
  IF normalized IS NULL OR length(normalized) < 3 THEN
    RAISE EXCEPTION 'invalid_code';
  END IF;

  SELECT ic.id INTO rid
  FROM invite_codes ic
  WHERE ic.code = normalized AND ic.used_by IS NULL
  FOR UPDATE;

  IF rid IS NULL THEN
    RAISE EXCEPTION 'invalid_code';
  END IF;

  UPDATE invite_codes SET used_by = uid, used_at = now() WHERE id = rid;
  UPDATE profiles SET tier = 'pro' WHERE id = uid;
END;
$$;

REVOKE ALL ON FUNCTION redeem_family_invite_code(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION redeem_family_invite_code(text) TO authenticated;
GRANT EXECUTE ON FUNCTION redeem_family_invite_code(text) TO service_role;
