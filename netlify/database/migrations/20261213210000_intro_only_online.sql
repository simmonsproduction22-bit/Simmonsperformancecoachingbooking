-- Only the intro lesson is sold online on the live page. Packages, groups and
-- in-home are arranged by text (5, 10 and 20 lesson packages) until a client
-- portal exists. Existing balances are untouched; the coach can reactivate any
-- package from the dashboard, and private offer links keep working.
UPDATE packages SET active = false
WHERE coach_id IN (SELECT id FROM coaches WHERE slug = 'connor-simmons')
  AND offer_token IS NULL
  AND NOT first_time_only
  AND active;
