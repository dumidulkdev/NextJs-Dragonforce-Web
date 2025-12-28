-- Add tags column to posts table
-- Run this in Supabase SQL Editor if posts table already exists

ALTER TABLE posts ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}';
