import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase";
import { cookies } from "next/headers";

// GET - Get all backup configs (admin only)
export async function GET() {
  try {
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get("session_token")?.value;

    if (!sessionToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createServerSupabaseClient();

    // Verify admin session
    const { data: session } = await supabase
      .from("sessions")
      .select("user_id, expires_at")
      .eq("token", sessionToken)
      .single();

    if (!session || new Date(session.expires_at) < new Date()) {
      return NextResponse.json({ error: "Session expired" }, { status: 401 });
    }

    // Check if user is admin
    const { data: user } = await supabase
      .from("users")
      .select("is_admin")
      .eq("id", session.user_id)
      .single();

    if (!user?.is_admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Get all backup configs
    const { data: configs, error } = await supabase
      .from("backup_configs")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Fetch backup configs error:", error);
      return NextResponse.json(
        { error: "Failed to fetch backup configs" },
        { status: 500 }
      );
    }

    // Get global visibility setting
    const { data: setting } = await supabase
      .from("app_settings")
      .select("value")
      .eq("key", "backup_configs_enabled")
      .single();

    const globalEnabled = setting?.value?.enabled ?? true;

    return NextResponse.json({
      configs: configs || [],
      globalEnabled
    });
  } catch (error) {
    console.error("Get backup configs error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST - Create new backup config
export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get("session_token")?.value;

    if (!sessionToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createServerSupabaseClient();

    // Verify admin session
    const { data: session } = await supabase
      .from("sessions")
      .select("user_id, expires_at")
      .eq("token", sessionToken)
      .single();

    if (!session || new Date(session.expires_at) < new Date()) {
      return NextResponse.json({ error: "Session expired" }, { status: 401 });
    }

    // Check if user is admin
    const { data: user } = await supabase
      .from("users")
      .select("is_admin")
      .eq("id", session.user_id)
      .single();

    if (!user?.is_admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const { name, isp, config_data } = body;

    if (!name || !config_data) {
      return NextResponse.json(
        { error: "Name and config data are required" },
        { status: 400 }
      );
    }

    // Create backup config
    const { data: config, error } = await supabase
      .from("backup_configs")
      .insert({
        name,
        isp: isp || null,
        config_data,
        is_visible: true,
      })
      .select()
      .single();

    if (error) {
      console.error("Create backup config error:", error);
      return NextResponse.json(
        { error: "Failed to create backup config" },
        { status: 500 }
      );
    }

    return NextResponse.json({ config }, { status: 201 });
  } catch (error) {
    console.error("Create backup config error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
