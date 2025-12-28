import { cookies } from "next/headers";
import { createServerSupabaseClient } from "./supabase";

export interface AdminUser {
  id: string;
  phone: string;
  name: string | null;
  is_admin: boolean;
}

export async function getAdminUser(): Promise<AdminUser | null> {
  try {
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get("session_token")?.value;

    if (!sessionToken) {
      return null;
    }

    const supabase = createServerSupabaseClient();

    // Get session
    const { data: session } = await supabase
      .from("sessions")
      .select("user_id, expires_at")
      .eq("token", sessionToken)
      .single();

    if (!session || new Date(session.expires_at) < new Date()) {
      return null;
    }

    // Get user and check if admin
    const { data: user } = await supabase
      .from("users")
      .select("id, phone, name, is_admin, is_active")
      .eq("id", session.user_id)
      .single();

    if (!user || !user.is_active || !user.is_admin) {
      return null;
    }

    return {
      id: user.id,
      phone: user.phone,
      name: user.name,
      is_admin: user.is_admin,
    };
  } catch (error) {
    console.error("Admin auth error:", error);
    return null;
  }
}

// Get any authenticated user (not just admin)
export interface AuthUser {
  id: string;
  phone: string;
  name: string | null;
  is_admin: boolean;
}

export async function getAuthUser(): Promise<AuthUser | null> {
  try {
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get("session_token")?.value;

    if (!sessionToken) {
      return null;
    }

    const supabase = createServerSupabaseClient();

    // Get session
    const { data: session } = await supabase
      .from("sessions")
      .select("user_id, expires_at")
      .eq("token", sessionToken)
      .single();

    if (!session || new Date(session.expires_at) < new Date()) {
      return null;
    }

    // Get user
    const { data: user } = await supabase
      .from("users")
      .select("id, phone, name, is_admin, is_active")
      .eq("id", session.user_id)
      .single();

    if (!user || !user.is_active) {
      return null;
    }

    return {
      id: user.id,
      phone: user.phone,
      name: user.name,
      is_admin: user.is_admin,
    };
  } catch (error) {
    console.error("Auth error:", error);
    return null;
  }
}

export async function requireAdmin(): Promise<AdminUser> {
  const admin = await getAdminUser();
  if (!admin) {
    throw new Error("Unauthorized");
  }
  return admin;
}
