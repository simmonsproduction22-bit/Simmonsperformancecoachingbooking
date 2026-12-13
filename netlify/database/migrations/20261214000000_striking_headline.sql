-- Headline says "striking" instead of "Muay Thai".
UPDATE coaches SET headline = 'Private MMA, striking, and grappling coaching in Dallas.'
WHERE slug IN ('connor-simmons', 'simmons')
  AND headline = 'Private MMA, Muay Thai, and grappling coaching in Dallas.';
