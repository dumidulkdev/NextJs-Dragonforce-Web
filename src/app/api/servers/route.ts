import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase";

// GET - Get all servers (public) - shows all servers including offline ones
export async function GET() {
  try {
    const supabase = createServerSupabaseClient();
    // Only select non-sensitive fields for public API
    const { data: servers, error } = await supabase
      .from("servers")
      .select("id, name, location, country_code, flag, status, server_tier, is_premium, load_percentage, created_at")
      .order("name", { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Calculate stats
    const online = servers?.filter((s) => s.status === "online").length || 0;
    const offline = servers?.filter((s) => s.status === "offline").length || 0;
    const maintenance =
      servers?.filter((s) => s.status === "maintenance").length || 0;
    const locations = new Set(servers?.map((s) => s.country_code)).size;
    const onlineServers = servers?.filter((s) => s.status === "online") || [];
    const avgLoad =
      onlineServers.length > 0
        ? Math.round(
            onlineServers.reduce((sum, s) => sum + (s.load_percentage || 0), 0) /
              onlineServers.length
          )
        : 0;

    return NextResponse.json({
      servers: servers || [],
      stats: {
        online,
        offline,
        maintenance,
        locations,
        avgLoad,
      },
    });
  } catch (error) {
    console.error("Get servers error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
