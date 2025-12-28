import { NextRequest, NextResponse } from "next/server";
import { getAdminUser } from "@/lib/admin-auth";
import { createServerSupabaseClient } from "@/lib/supabase";

// GET - Get single server
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAdminUser();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const supabase = createServerSupabaseClient();
    const { data: server, error } = await supabase
      .from("servers")
      .select("*")
      .eq("id", id)
      .single();

    if (error || !server) {
      return NextResponse.json({ error: "Server not found" }, { status: 404 });
    }

    return NextResponse.json({ server });
  } catch (error) {
    console.error("Get server error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// PUT - Update server
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAdminUser();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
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

    const supabase = createServerSupabaseClient();
    const { data: updatedServer, error } = await supabase
      .from("servers")
      .update({
        name,
        location,
        country_code: country_code?.toUpperCase(),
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
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ server: updatedServer });
  } catch (error) {
    console.error("Update server error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// DELETE - Delete server
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAdminUser();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const supabase = createServerSupabaseClient();
    const { error } = await supabase.from("servers").delete().eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete server error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
