-- Persistent, rotating retention challenge catalogue and per-member assignments.
CREATE TABLE IF NOT EXISTS retention_challenge_catalogue (
  challenge_key TEXT PRIMARY KEY,
  game_key TEXT NOT NULL CHECK(game_key IN ('football_runner','mystery_footballer','both')),
  period_type TEXT NOT NULL CHECK(period_type IN ('daily','weekly')),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  metric_key TEXT NOT NULL,
  target INTEGER NOT NULL CHECK(target > 0),
  active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS retention_challenge_assignments (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES telegram_users(telegram_user_id) ON DELETE CASCADE,
  challenge_key TEXT NOT NULL REFERENCES retention_challenge_catalogue(challenge_key),
  period_type TEXT NOT NULL CHECK(period_type IN ('daily','weekly')),
  period_start TEXT NOT NULL,
  period_end TEXT NOT NULL,
  reward_amount INTEGER NOT NULL CHECK(reward_amount BETWEEN 1000 AND 5000),
  claimed_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id,period_type,period_start,challenge_key)
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_retention_assignment_user_period
  ON retention_challenge_assignments(user_id,period_type,period_start,challenge_key);
CREATE INDEX IF NOT EXISTS idx_retention_assignment_history
  ON retention_challenge_assignments(user_id,challenge_key,created_at DESC);
INSERT OR IGNORE INTO retention_challenge_catalogue
(challenge_key,game_key,period_type,title,description,metric_key,target) VALUES
('runner_daily_run','football_runner','daily','One more run','Complete one Football Runner session today.','runner_runs',1),
('runner_daily_distance','football_runner','daily','Cover the distance','Travel 1,000 metres in Football Runner today.','runner_distance',1000),
('runner_daily_balls','football_runner','daily','Ball collector','Collect 10 footballs in Football Runner today.','runner_footballs',10),
('runner_daily_points','football_runner','daily','Chase the score','Score 2,000 points in Football Runner today.','runner_points',2000),
('runner_daily_three','football_runner','daily','Three-run rhythm','Complete three Football Runner sessions today.','runner_runs',3),
('runner_daily_longrun','football_runner','daily','Long-distance day','Reach 2,500 metres across your runs today.','runner_distance',2500),
('runner_daily_balls20','football_runner','daily','Double the collection','Collect 20 footballs across your runs today.','runner_footballs',20),
('mystery_daily_attempt','mystery_footballer','daily','Crack the mystery','Complete one Mystery Footballer challenge today.','mystery_attempts',1),
('mystery_daily_correct','mystery_footballer','daily','Get three right','Answer at least three questions correctly today.','mystery_correct',3),
('mystery_daily_win','mystery_footballer','daily','Perfect identification','Win one Mystery Footballer challenge today.','mystery_wins',1),
('mystery_daily_two','mystery_footballer','daily','Back for another','Complete two Mystery Footballer challenges today.','mystery_attempts',2),
('mystery_daily_wins2','mystery_footballer','daily','Two clean wins','Win two Mystery Footballer challenges today.','mystery_wins',2),
('mystery_daily_correct6','mystery_footballer','daily','Football knowledge','Get six correct answers across completed challenges today.','mystery_correct',6),
('mystery_daily_hard','mystery_footballer','daily','Step up the difficulty','Win one Hard Mystery Footballer challenge today.','mystery_hard_wins',1),
('weekly_games5','both','weekly','A week in the game','Complete five game sessions across both games this week.','weekly_games',5),
('weekly_runner5','football_runner','weekly','Runner regular','Complete five Football Runner sessions this week.','weekly_runner_runs',5),
('weekly_runner_distance','football_runner','weekly','Five-kilometre week','Travel 5,000 metres in Football Runner this week.','weekly_runner_distance',5000),
('weekly_runner_balls','football_runner','weekly','Weekly ball hunt','Collect 50 footballs in Football Runner this week.','weekly_runner_footballs',50),
('weekly_mystery3','mystery_footballer','weekly','Mystery regular','Complete three Mystery Footballer challenges this week.','weekly_mystery_attempts',3),
('weekly_mystery_wins3','mystery_footballer','weekly','Three perfect sets','Win three Mystery Footballer challenges this week.','weekly_mystery_wins',3),
('weekly_mystery_correct15','mystery_footballer','weekly','The football brain','Answer 15 questions correctly across completed challenges this week.','weekly_mystery_correct',15);
