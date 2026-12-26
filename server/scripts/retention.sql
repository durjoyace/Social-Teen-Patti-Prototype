-- Exact UTC calendar-day returns after a player's first multiplayer hand.
-- A cohort enters each denominator only after the entire return day closes.
WITH first_play AS (
  SELECT "userId", min(day) AS cohort
  FROM "SocialDay" GROUP BY "userId"
), returns AS (
  SELECT f.cohort, d.n, count(*) AS eligible, count(s.day) AS returned
  FROM first_play f CROSS JOIN (VALUES (1), (7), (30)) AS d(n)
  LEFT JOIN "SocialDay" s ON s."userId" = f."userId" AND s.day = f.cohort + d.n
  WHERE f.cohort + d.n < (now() AT TIME ZONE 'UTC')::date
  GROUP BY f.cohort, d.n
)
SELECT cohort, n AS return_day, eligible, returned,
  round(100.0 * returned / eligible, 2) AS retention_pct
FROM returns ORDER BY cohort DESC, return_day;
