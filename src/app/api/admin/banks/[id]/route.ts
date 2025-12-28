import { NextResponse } from "next/server";
import { getAdminUser } from "@/lib/admin-auth";
import { createServerSupabaseClient } from "@/lib/supabase";

// GET - Get single bank account
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAdminUser();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const supabase = createServerSupabaseClient();
    const { data: bank, error } = await supabase
      .from("bank_accounts")
      .select("*")
      .eq("id", id)
      .single();

    if (error || !bank) {
      return NextResponse.json({ error: "Bank not found" }, { status: 404 });
    }

    return NextResponse.json({ bank });
  } catch (error) {
    console.error("Get bank error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// PUT - Update bank account
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAdminUser();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { bank_name, account_name, account_number, branch, swift_code, is_active, display_order } = body;

    const supabase = createServerSupabaseClient();
    const { data: bank, error } = await supabase
      .from("bank_accounts")
      .update({
        bank_name,
        account_name,
        account_number,
        branch: branch || null,
        swift_code: swift_code || null,
        is_active: is_active ?? true,
        display_order: display_order || 0,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("Update bank error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ bank });
  } catch (error) {
    console.error("Update bank error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// DELETE - Delete bank account
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAdminUser();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const supabase = createServerSupabaseClient();
    const { error } = await supabase
      .from("bank_accounts")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("Delete bank error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete bank error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
