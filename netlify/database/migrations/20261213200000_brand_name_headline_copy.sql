-- Copy cleanup: business name in the header, a plain headline, and package
-- descriptions that don't repeat what the card already shows (price per lesson,
-- "New clients only", "Best value"). Only changes text still set to the old wording.
UPDATE coaches SET name = 'Simmons Performance Coaching'
WHERE slug IN ('connor-simmons', 'simmons') AND name = 'Connor Simmons';

UPDATE coaches SET headline = 'Private MMA, Muay Thai, and grappling coaching in Dallas.'
WHERE slug IN ('connor-simmons', 'simmons');

UPDATE packages p SET description = 'Your first 60-minute private lesson with Connor.'
FROM coaches c WHERE p.coach_id = c.id AND c.slug IN ('connor-simmons', 'simmons')
  AND p.description = 'Your first 60-minute private lesson with Connor. New clients only.';
UPDATE packages p SET description = 'Eight private lessons.'
FROM coaches c WHERE p.coach_id = c.id AND c.slug IN ('connor-simmons', 'simmons')
  AND p.description = 'Eight private lessons at $110 each.';
UPDATE packages p SET description = 'Twelve private lessons.'
FROM coaches c WHERE p.coach_id = c.id AND c.slug IN ('connor-simmons', 'simmons')
  AND p.description = 'Twelve private lessons at $100 each. Best value.';
