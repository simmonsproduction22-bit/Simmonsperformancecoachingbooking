-- Pay by Venmo: same flow as Zelle and Cash App (the client uploads a screenshot and the coach approves it).
ALTER TABLE coaches ADD COLUMN venmo_handle TEXT NOT NULL DEFAULT '';   -- Venmo username, without the @

ALTER TABLE purchases DROP CONSTRAINT purchases_method_check;
ALTER TABLE purchases ADD CONSTRAINT purchases_method_check CHECK (method IN ('card', 'offline', 'zelle', 'cashapp', 'venmo', 'stripe'));

UPDATE coaches SET venmo_handle = 'ConnorSPC' WHERE slug IN ('connor-simmons', 'simmons') AND venmo_handle = '';
