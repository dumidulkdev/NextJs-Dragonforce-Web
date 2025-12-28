import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase";
import { cookies } from "next/headers";
import {
  enableBackupClients,
  disableBackupClients,
  updateBackupConfigsVisibility,
} from "@/lib/backup-system";

// POST - Manually trigger backup system (for testing)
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
    const { action } = body;

    if (action === "enable") {
      console.log("[Trigger API] Enabling backup clients...");
      // Enable backup clients
      const result = await enableBackupClients();
      await updateBackupConfigsVisibility(true, "Manually enabled by admin");

      console.log("[Trigger API] Enable result:", result);

      return NextResponse.json({
        success: result.enabled > 0,
        message: result.enabled > 0
          ? `Backup system activated (${result.enabled} clients enabled, ${result.failed} failed)`
          : `Failed to enable backup clients: ${result.details.join(", ")}`,
        result,
      });
    }

    if (action === "disable") {
      console.log("[Trigger API] Disabling backup clients...");
      // Disable backup clients
      const result = await disableBackupClients();
      await updateBackupConfigsVisibility(false, "Manually disabled by admin");

      console.log("[Trigger API] Disable result:", result);

      return NextResponse.json({
        success: result.disabled > 0,
        message: result.disabled > 0
          ? `Backup system deactivated (${result.disabled} clients disabled, ${result.failed} failed)`
          : `Failed to disable backup clients: ${result.details.join(", ")}`,
        result,
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Manual backup trigger error:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
