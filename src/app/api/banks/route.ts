import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase";

// GET - Get active bank accounts (public)
export async function GET() {
  try {
    const supabase = createServerSupabaseClient();
    const { data: banks, error } = await supabase
      .from("bank_accounts")
      .select("id, bank_name, account_name, account_number, branch, swift_code")
      .eq("is_active", true)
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
