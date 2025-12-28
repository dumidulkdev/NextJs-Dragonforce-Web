import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Server-side client with service role key for admin operations
export const createServerSupabaseClient = () => {
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  return createClient(supabaseUrl, supabaseServiceKey);
};

// Database types
export interface User {
  id: string;
  phone: string;
  password_hash: string | null;
  name: string | null;
  created_at: string;
  updated_at: string;
  is_active: boolean;
  is_verified: boolean;
  is_admin: boolean;
}

export interface Session {
  id: string;
  user_id: string;
  token: string;
  expires_at: string;
  created_at: string;
}

export interface Package {
  id: string;
  name: string;
  description: string | null;
  price: number;
  duration_days: number;
  data_limit_gb: number | null;
  server_access: number | null;
  features: string[];
  isp: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Server {
  id: string;
  name: string;
  location: string;
  country_code: string;
  flag: string | null;
  ip_address: string | null;
  port: number | null;
  protocol: string;
  status: "online" | "maintenance" | "offline";
  is_premium: boolean;
  load_percentage: number;
  created_at: string;
}

export interface Post {
  id: string;
  title: string;
  slug: string;
  content: string | null;
  excerpt: string | null;
  cover_image: string | null;
  tags: string[];
  author_id: string | null;
  is_published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}
