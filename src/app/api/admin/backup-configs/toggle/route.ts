import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase";
import { cookies } from "next/headers";

// POST - Toggle global backup configs visibility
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
    const { enabled } = body;

    // Update or insert the setting
    const { error } = await supabase
      .from("app_settings")
      .upsert({
        key: "backup_configs_enabled",
        value: { enabled },
        updated_at: new Date().toISOString(),
      });

    if (error) {
      console.error("Toggle backup configs error:", error);
      return NextResponse.json(
        { error: "Failed to toggle backup configs" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, enabled });
  } catch (error) {
    console.error("Toggle backup configs error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
