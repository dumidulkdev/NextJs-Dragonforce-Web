import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase";
import { cookies } from "next/headers";

// GET - Get user's configs
export async function GET() {
  try {
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get("session_token")?.value;

    if (!sessionToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createServerSupabaseClient();

    // Get session
    const { data: session } = await supabase
      .from("sessions")
      .select("user_id, expires_at")
      .eq("token", sessionToken)
      .single();

    if (!session || new Date(session.expires_at) < new Date()) {
      return NextResponse.json({ error: "Session expired" }, { status: 401 });
    }

    // Get user's configs with order and server details
    const { data: configs, error } = await supabase
      .from("configs")
      .select(`
        id,
        config_name,
        config_type,
        config_data,
        is_active,
        downloads,
        created_at,
        expires_at,
        order:orders(
          id,
          verification_token,
          quantity,
          package:packages(name, duration_days, isp)
        ),
        server:servers(id, name, flag, location, server_tier)
      `)
      .eq("user_id", session.user_id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Fetch configs error:", error);
      return NextResponse.json(
        { error: "Failed to fetch configs" },
        { status: 500 }
      );
    }

    return NextResponse.json({ configs: configs || [] });
  } catch (error) {
    console.error("Get configs error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
