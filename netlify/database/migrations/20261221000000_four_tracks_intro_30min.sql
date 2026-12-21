-- The page now leads with four training tracks (strength, striking, grappling, MMA), and the $50 intro
-- lesson is 30 minutes. Only rows still holding the earlier wording are changed.
UPDATE coaches SET headline = 'Private strength, striking, grappling & MMA coaching in Dallas.'
WHERE slug IN ('connor-simmons', 'simmons')
  AND headline = 'Private MMA, striking, and grappling coaching in Dallas.';

UPDATE packages SET description = 'Your first private lesson with Connor: a 30-minute 1-on-1 session.'
WHERE coach_id IN (SELECT id FROM coaches WHERE slug IN ('connor-simmons', 'simmons'))
  AND first_time_only
  AND description = 'Your first 60-minute private lesson with Connor.';
