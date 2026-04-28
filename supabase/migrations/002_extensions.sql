-- 002_extensions.sql
-- Profile enhancements: meta, streak tracking
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS profile_meta JSONB DEFAULT '{}' NOT NULL,
  ADD COLUMN IF NOT EXISTS streak INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_cooked INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS streak_updated DATE;

-- Global chat table (replaces localStorage)
CREATE TABLE IF NOT EXISTS global_chat (
  id        UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id   UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  text      TEXT NOT NULL CHECK (char_length(text) <= 400),
  channel   TEXT NOT NULL DEFAULT 'pl',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE global_chat ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone can read global chat"
  ON global_chat FOR SELECT USING (true);
CREATE POLICY "authenticated users can insert global chat"
  ON global_chat FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "users can delete own messages"
  ON global_chat FOR DELETE USING (auth.uid() = user_id);

-- Prune old messages (keep last 300 per channel) via trigger
CREATE OR REPLACE FUNCTION prune_global_chat() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  DELETE FROM global_chat
  WHERE channel = NEW.channel
    AND id NOT IN (
      SELECT id FROM global_chat WHERE channel = NEW.channel
      ORDER BY created_at DESC LIMIT 300
    );
  RETURN NULL;
END;
$$;
DROP TRIGGER IF EXISTS trg_prune_global_chat ON global_chat;
CREATE TRIGGER trg_prune_global_chat
  AFTER INSERT ON global_chat
  FOR EACH ROW EXECUTE FUNCTION prune_global_chat();

-- Battle submissions table (replaces localStorage)
CREATE TABLE IF NOT EXISTS battle_submissions (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id      UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  username     TEXT NOT NULL,
  recipe_id    UUID REFERENCES recipes(id) ON DELETE CASCADE,
  recipe_title TEXT NOT NULL,
  photo        TEXT,
  votes        UUID[] DEFAULT '{}',
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id)  -- one submission per user per challenge
);
ALTER TABLE battle_submissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone can read battle submissions"
  ON battle_submissions FOR SELECT USING (true);
CREATE POLICY "authenticated users can submit"
  ON battle_submissions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "authenticated users can vote"
  ON battle_submissions FOR UPDATE USING (true);

-- RPC to get streak leaderboard (top 50)
CREATE OR REPLACE FUNCTION get_streak_leaderboard()
RETURNS TABLE (id UUID, username TEXT, streak INT, total_cooked INT)
LANGUAGE sql STABLE AS $$
  SELECT id, username, streak, total_cooked
  FROM profiles
  WHERE streak > 0
  ORDER BY streak DESC, total_cooked DESC
  LIMIT 50;
$$;

-- Enable Realtime for global_chat
ALTER PUBLICATION supabase_realtime ADD TABLE global_chat;
