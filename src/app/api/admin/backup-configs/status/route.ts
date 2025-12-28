import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase";
import { cookies } from "next/headers";

// GET - Get backup system auto-status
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

    // Get backup system auto-status
    const { data: statusSetting } = await supabase
      .from("app_settings")
      .select("value")
      .eq("key", "backup_configs_status")
      .single();

    return NextResponse.json({
      isActive: statusSetting?.value?.enabled ?? false,
      reason: statusSetting?.value?.reason ?? "System initialized",
      autoTriggered: statusSetting?.value?.autoTriggered ?? false,
      updatedAt: statusSetting?.value?.updatedAt ?? null,
    });
  } catch (error) {
    console.error("Get backup status error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
