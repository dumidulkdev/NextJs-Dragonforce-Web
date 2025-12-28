-- Offers/Promotions table
CREATE TABLE IF NOT EXISTS offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  description TEXT,
  offer_type VARCHAR(50) DEFAULT 'promotion', -- 'promotion', 'news', 'announcement', 'discount'
  discount_percentage INTEGER, -- Optional: for discount offers
  promo_code VARCHAR(50), -- Optional: promo code if any
  image_url TEXT, -- AI-generated or uploaded image URL
  background_color VARCHAR(20) DEFAULT '#10b981', -- Fallback gradient color
  valid_from TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  valid_till TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN DEFAULT true,
  priority INTEGER DEFAULT 0, -- Higher priority shows first
  click_url TEXT, -- Optional: URL when offer is clicked
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for active offers query
CREATE INDEX IF NOT EXISTS idx_offers_active ON offers (is_active, valid_till, priority DESC);

-- Sample offers (optional - for testing)
-- INSERT INTO offers (title, description, offer_type, valid_till, background_color) VALUES
-- ('50% OFF Premium', 'Get 50% off on all premium packages this week!', 'discount', NOW() + INTERVAL '7 days', '#10b981'),
-- ('New Singapore Server', 'We just added a new high-speed Singapore server!', 'news', NOW() + INTERVAL '30 days', '#3b82f6');
