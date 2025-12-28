import { NextRequest, NextResponse } from "next/server";
import { getAdminUser } from "@/lib/admin-auth";
import { createServerSupabaseClient } from "@/lib/supabase";

// GET - Get single user with details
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

    // Get user details
    const { data: user, error: userError } = await supabase
      .from("users")
      .select("*")
      .eq("id", id)
      .single();

    if (userError || !user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Get user's subscriptions
    const { data: subscriptions } = await supabase
      .from("subscriptions")
      .select("*, packages(*)")
      .eq("user_id", id)
      .order("created_at", { ascending: false });

    // Get user's orders (purchases)
    const { data: orders } = await supabase
      .from("orders")
      .select("*, packages:package_id(*), servers:server_id(*)")
      .eq("user_id", id)
      .order("created_at", { ascending: false });

    // Get user's configs
    const { data: configs } = await supabase
      .from("configs")
      .select("id, config_name, config_type, is_active, downloads, created_at, expires_at, panel_email, servers(id, name, flag, location, country_code)")
      .eq("user_id", id)
      .order("created_at", { ascending: false });

    // Get user's download history
    const { data: downloads } = await supabase
      .from("downloads")
      .select("*, configs(*, servers(*))")
      .eq("user_id", id)
      .order("downloaded_at", { ascending: false })
      .limit(20);

    return NextResponse.json({
      user,
      subscriptions: subscriptions || [],
      orders: orders || [],
      configs: configs || [],
      downloads: downloads || [],
    });
  } catch (error) {
    console.error("Get user error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// PUT - Update user (toggle admin, etc.)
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
    const { is_admin, is_active, is_verified, name } = body;

    const supabase = createServerSupabaseClient();
    const updateData: Record<string, unknown> = {};

    if (typeof is_admin === "boolean") updateData.is_admin = is_admin;
    if (typeof is_active === "boolean") updateData.is_active = is_active;
    if (typeof is_verified === "boolean") updateData.is_verified = is_verified;
    if (name !== undefined) updateData.name = name;

    const { data: updatedUser, error } = await supabase
      .from("users")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ user: updatedUser });
  } catch (error) {
    console.error("Update user error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// DELETE - Delete user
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

    // Don't allow deleting yourself
    if (admin.id === id) {
      return NextResponse.json(
        { error: "Cannot delete your own account" },
        { status: 400 }
      );
    }

    const { error } = await supabase.from("users").delete().eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete user error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
