-- New main line on the home page. Only rows still holding the earlier headline are changed.
UPDATE coaches SET headline = 'Best hour of your day.'
WHERE slug IN ('connor-simmons', 'simmons')
  AND headline = 'Private strength, striking, grappling & MMA coaching in Dallas.';

-- Connor competes at 145 lb (the bio said 146).
UPDATE coaches SET bio = replace(bio, 'compete at 146 lb', 'compete at 145 lb')
WHERE slug IN ('connor-simmons', 'simmons') AND bio LIKE '%compete at 146 lb%';
