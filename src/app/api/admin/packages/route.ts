import { NextRequest, NextResponse } from "next/server";
import { getAdminUser } from "@/lib/admin-auth";
import { createServerSupabaseClient } from "@/lib/supabase";

// GET - Get all packages (admin view includes inactive)
export async function GET() {
  try {
    const admin = await getAdminUser();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createServerSupabaseClient();
    const { data: packages, error } = await supabase
      .from("packages")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ packages });
  } catch (error) {
    console.error("Get packages error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST - Create new package
export async function POST(request: NextRequest) {
  try {
    const admin = await getAdminUser();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { name, description, price, duration_days, data_limit_gb, server_access, features, isp, is_active } = body;

    if (!name || !price || !duration_days) {
      return NextResponse.json({ error: "Name, price, and duration are required" }, { status: 400 });
    }

    const supabase = createServerSupabaseClient();
    const { data: newPackage, error } = await supabase
      .from("packages")
      .insert({
        name,
        description: description || null,
        price: parseFloat(price),
        duration_days: parseInt(duration_days),
        data_limit_gb: data_limit_gb ? parseInt(data_limit_gb) : null,
        server_access: server_access ? parseInt(server_access) : null,
        features: features || [],
        isp: isp || null,
        is_active: is_active ?? true,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ package: newPackage });
  } catch (error) {
    console.error("Create package error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
