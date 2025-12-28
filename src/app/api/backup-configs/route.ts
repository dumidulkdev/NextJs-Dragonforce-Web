import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase";
import { cookies } from "next/headers";

// GET - Get backup configs status and data for users
export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get("session_token")?.value;

    if (!sessionToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createServerSupabaseClient();

    // Verify session
    const { data: session } = await supabase
      .from("sessions")
      .select("user_id, expires_at")
      .eq("token", sessionToken)
      .single();

    if (!session || new Date(session.expires_at) < new Date()) {
      return NextResponse.json({ error: "Session expired" }, { status: 401 });
    }

    // Check backup system status (auto-triggered by server health)
    const { data: backupStatus } = await supabase
      .from("app_settings")
      .select("value")
      .eq("key", "backup_configs_status")
      .single();

    // Check manual admin override
    const { data: manualSetting } = await supabase
      .from("app_settings")
      .select("value")
      .eq("key", "backup_configs_enabled")
      .single();

    const isBackupActive = backupStatus?.value?.enabled ?? false;
    const manualEnabled = manualSetting?.value?.enabled ?? false;
    const reason = backupStatus?.value?.reason ?? "";

    // Backup configs are shown if either:
    // 1. Auto-triggered (server down)
    // 2. Manually enabled by admin
    const showConfigs = isBackupActive || manualEnabled;

    // Enforce origin check to reduce manual cross-origin hits
    const allowedOrigin = process.env.NEXT_PUBLIC_SITE_URL;
    const requestOrigin = request.headers.get("origin");
    if (allowedOrigin && requestOrigin && !requestOrigin.startsWith(allowedOrigin)) {
      return NextResponse.json({ error: "Unauthorized origin" }, { status: 403 });
    }

    // If backups are not active/allowed, block access
    if (!showConfigs) {
      return NextResponse.json({
        configs: [],
        isActive: false,
        showConfigs: false,
        statusMessage: "✅ All main servers are online and working properly. Backup configs are currently inactive.",
        statusType: "success" as const,
        reason,
        updatedAt: backupStatus?.value?.updatedAt ?? null,
      }, { status: 403 });
    }

    // Get backup configs
    const { data: configs, error } = await supabase
      .from("backup_configs")
      .select("id, name, isp, config_data, created_at")
      .eq("is_visible", true)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Fetch backup configs error:", error);
      return NextResponse.json(
        { error: "Failed to fetch backup configs" },
        { status: 500 }
      );
    }

    // Status message for users
    let statusMessage = "";
    let statusType: "success" | "warning" | "info" = "info";

    // At this point configs are allowed (showConfigs true)
    statusMessage = "⚡ Main servers are currently experiencing issues. These backup configs are now active and ready to use.";
    statusType = "warning";

    return NextResponse.json({
      configs: configs || [],
      isActive: isBackupActive,
      showConfigs,
      statusMessage,
      statusType,
      reason,
      updatedAt: backupStatus?.value?.updatedAt ?? null,
    });
  } catch (error) {
    console.error("Get backup configs error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
