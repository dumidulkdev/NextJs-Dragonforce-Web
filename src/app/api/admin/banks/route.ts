import { NextResponse } from "next/server";
import { getAdminUser } from "@/lib/admin-auth";
import { createServerSupabaseClient } from "@/lib/supabase";

// GET - Get all bank accounts
export async function GET() {
  try {
    const admin = await getAdminUser();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createServerSupabaseClient();
    const { data: banks, error } = await supabase
      .from("bank_accounts")
      .select("*")
      .order("display_order", { ascending: true });

    if (error) {
      console.error("Fetch banks error:", error);
      return NextResponse.json({ error: "Failed to fetch banks" }, { status: 500 });
    }

    return NextResponse.json({ banks: banks || [] });
  } catch (error) {
    console.error("Get banks error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST - Create new bank account
export async function POST(request: Request) {
  try {
    const admin = await getAdminUser();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { bank_name, account_name, account_number, branch, swift_code, is_active, display_order } = body;

    if (!bank_name || !account_name || !account_number) {
      return NextResponse.json(
        { error: "Bank name, account name, and account number are required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();
    const { data: bank, error } = await supabase
      .from("bank_accounts")
      .insert({
        bank_name,
        account_name,
        account_number,
        branch: branch || null,
        swift_code: swift_code || null,
        is_active: is_active ?? true,
        display_order: display_order || 0,
      })
      .select()
      .single();

    if (error) {
      console.error("Create bank error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ bank }, { status: 201 });
  } catch (error) {
    console.error("Create bank error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
