import { NextRequest, NextResponse } from "next/server";
import { getAdminUser } from "@/lib/admin-auth";
import { createServerSupabaseClient } from "@/lib/supabase";

// GET - Get single package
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
    const { data: pkg, error } = await supabase
      .from("packages")
      .select("*")
      .eq("id", id)
      .single();

    if (error || !pkg) {
      return NextResponse.json({ error: "Package not found" }, { status: 404 });
    }

    return NextResponse.json({ package: pkg });
  } catch (error) {
    console.error("Get package error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// PUT - Update package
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
    const { name, description, price, duration_days, data_limit_gb, server_access, features, isp, is_active } = body;

    const supabase = createServerSupabaseClient();
    const { data: updatedPackage, error } = await supabase
      .from("packages")
      .update({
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
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ package: updatedPackage });
  } catch (error) {
    console.error("Update package error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// DELETE - Delete package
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

    // Check if package is referenced by any orders (if orders table exists)
    try {
      const { data: orders } = await supabase
        .from("orders")
        .select("id")
        .eq("package_id", id)
        .limit(1);

      if (orders && orders.length > 0) {
        return NextResponse.json(
          { error: "Cannot delete package. It has existing orders. Consider deactivating it instead." },
          { status: 400 }
        );
      }
    } catch {
      // Orders table might not exist yet, continue with delete
    }

    const { error } = await supabase
      .from("packages")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("Delete package error:", error);
      // Check for foreign key constraint
      if (error.code === "23503") {
        return NextResponse.json(
          { error: "Cannot delete package. It is referenced by other records." },
          { status: 400 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete package error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
