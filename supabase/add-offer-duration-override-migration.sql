-- Add benefit_type and duration override for offers
ALTER TABLE offers ADD COLUMN IF NOT EXISTS benefit_type VARCHAR(40) DEFAULT 'promotion';
-- Values: promotion, discount, announcement, news, two_year_validity
ALTER TABLE offers ADD COLUMN IF NOT EXISTS duration_override_days INTEGER;

-- Track applied benefit on orders for fulfillment (e.g., extended validity)
ALTER TABLE orders ADD COLUMN IF NOT EXISTS duration_override_days INTEGER;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS applied_benefit_type VARCHAR(40);

COMMENT ON COLUMN offers.benefit_type IS 'Type of benefit: promotion, discount, announcement, news, two_year_validity';
COMMENT ON COLUMN offers.duration_override_days IS 'Optional override of package duration (days) when promo applied';
COMMENT ON COLUMN orders.duration_override_days IS 'Extra validity days granted by promo';
COMMENT ON COLUMN orders.applied_benefit_type IS 'Benefit type applied to the order';
