-- Store the earned daily check-in streak tier and reward on each check-in.
-- Existing check-ins remain valid history and receive no retroactive SETHIS.
ALTER TABLE daily_checkins ADD COLUMN streak_day INTEGER NOT NULL DEFAULT 0 CHECK(streak_day BETWEEN 0 AND 7);
ALTER TABLE daily_checkins ADD COLUMN reward_amount INTEGER NOT NULL DEFAULT 0 CHECK(reward_amount >= 0);
CREATE INDEX IF NOT EXISTS idx_daily_checkins_reward_user_date
  ON daily_checkins(telegram_user_id, checkin_date DESC, reward_amount);
