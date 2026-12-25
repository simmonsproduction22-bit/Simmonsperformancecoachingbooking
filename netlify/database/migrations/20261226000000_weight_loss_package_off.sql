-- The 8-Week Weight Loss Transformation as a package: 24 private sessions for $3,000.
-- It is added switched OFF, so it is not listed and cannot be bought until it is turned on
-- under Packages in the dashboard.
INSERT INTO packages (coach_id, name, description, lesson_count, price_cents, expires_days, active, sort_order, kind, min_people, max_people, first_time_only)
SELECT c.id, '8-Week Weight Loss Transformation',
       '24 private sessions over 8 weeks, a personal roadmap and weekly weigh-ins.',
       24, 300000, 0, FALSE, 50, 'private', 1, 1, FALSE
FROM coaches c
WHERE c.slug IN ('connor-simmons', 'simmons')
  AND NOT EXISTS (SELECT 1 FROM packages p WHERE p.coach_id = c.id AND p.name = '8-Week Weight Loss Transformation');
