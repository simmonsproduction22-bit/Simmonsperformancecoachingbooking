-- New Cash App name.
UPDATE coaches SET cashapp_tag = '$ConnorSPC'
WHERE slug IN ('connor-simmons', 'simmons') AND cashapp_tag = '$ConnorSimmons2022';
