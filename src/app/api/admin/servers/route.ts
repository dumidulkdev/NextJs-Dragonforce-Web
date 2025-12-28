import { NextRequest, NextResponse } from "next/server";
import { getAdminUser } from "@/lib/admin-auth";
import { createServerSupabaseClient } from "@/lib/supabase";

// GET - Get all servers (admin)
export async function GET() {
  try {
    const admin = await getAdminUser();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createServerSupabaseClient();
    const { data: servers, error } = await supabase
      .from("servers")
      .select("*")
      .order("name", { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ servers });
  } catch (error) {
    console.error("Get servers error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST - Create new server
export async function POST(request: NextRequest) {
  try {
    const admin = await getAdminUser();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
      name,
      location,
      country_code,
      flag,
      ip_address,
      port,
      protocol,
      status,
      is_premium,
      server_tier,
      server_type,
      load_percentage,
      // 3X-UI Panel credentials
      panel_domain,
      panel_port,
      panel_base_path,
      panel_username,
      panel_password,
      panel_use_https,
      enable_monitoring,
    } = body;

    if (!name || !location || !country_code) {
      return NextResponse.json(
        { error: "Name, location, and country code are required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();
    const { data: newServer, error } = await supabase
      .from("servers")
      .insert({
        name,
        location,
        country_code: country_code.toUpperCase(),
        flag: flag || null,
        ip_address: ip_address || null,
        port: port || null,
        protocol: protocol || "vmess",
        status: status || "online",
        is_premium: is_premium ?? false,
        server_tier: server_tier || "lowend",
        server_type: server_type || "regular",
        load_percentage: load_percentage || 0,
        // 3X-UI Panel credentials
        panel_domain: panel_domain || null,
        panel_port: panel_port || 2053,
        panel_base_path: panel_base_path || "",
        panel_username: panel_username || null,
        panel_password: panel_password || null,
        panel_use_https: panel_use_https ?? true,
        enable_monitoring: enable_monitoring ?? false,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ server: newServer });
  } catch (error) {
    console.error("Create server error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
