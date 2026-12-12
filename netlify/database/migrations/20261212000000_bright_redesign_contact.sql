-- Site redesign (Dec 2026): new business email and phone format, the $50 intro lesson,
-- the new hero headline, bio, credentials and training locations, and package order
-- (Intro, Single, 8-Pack, 12-Pack). Applies to the owner's page (slug 'simmons') only.

-- The old personal address belongs to a separate brand: replace it anywhere it shows.
UPDATE coaches SET contact_email = 'Connor@SimmonsPerformanceCoaching.com'
WHERE slug = 'simmons' OR lower(contact_email) = 'simmonsmma26@gmail.com';
UPDATE coaches SET
  bio = replace(bio, 'SimmonsMMA26@gmail.com', 'Connor@SimmonsPerformanceCoaching.com'),
  payment_note = replace(payment_note, 'SimmonsMMA26@gmail.com', 'Connor@SimmonsPerformanceCoaching.com')
WHERE bio ILIKE '%simmonsmma%' OR payment_note ILIKE '%simmonsmma%';

UPDATE coaches SET
  contact_phone = '(469) 307-6899',
  headline      = 'You don''t have to be a fighter to train like one.',
  bio           = 'I''ve competed in over 200 grappling matches, fought professional Muay Thai in Thailand, and hold a 3-1 MMA record. I still compete at 146 lb, coach at Fortis MMA in Downtown Dallas, and train at Iron MMA in Richardson.',
  credentials   = '3-1 MMA record · 200+ grappling matches · Pro Muay Thai in Thailand · Coach at Fortis MMA (Dallas)',
  venues        = 'Fortis MMA (Downtown Dallas) · Iron MMA (Richardson) · In-home training'
WHERE slug = 'simmons';

-- $50 intro lesson (was $60). Earlier purchases keep the amount they paid.
UPDATE packages p SET
  price_cents = 5000,
  description = 'Your first 60-minute private lesson with Connor. New clients only.',
  sort_order  = 5
FROM coaches c
WHERE p.coach_id = c.id AND c.slug = 'simmons' AND p.first_time_only AND p.name = 'Intro Lesson';

UPDATE packages p SET sort_order = 10, description = 'One 60-minute private lesson.'
FROM coaches c WHERE p.coach_id = c.id AND c.slug = 'simmons' AND p.name = 'Single Lesson' AND p.offer_token IS NULL;
UPDATE packages p SET sort_order = 20
FROM coaches c WHERE p.coach_id = c.id AND c.slug = 'simmons' AND p.name = '8-Lesson Pack' AND p.offer_token IS NULL;
UPDATE packages p SET sort_order = 30
FROM coaches c WHERE p.coach_id = c.id AND c.slug = 'simmons' AND p.name = '12-Lesson Pack' AND p.offer_token IS NULL;
