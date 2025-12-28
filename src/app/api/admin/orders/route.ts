import { NextResponse } from "next/server";
import { getAdminUser } from "@/lib/admin-auth";
import { createServerSupabaseClient } from "@/lib/supabase";

// GET - Get all orders (admin)
export async function GET() {
  try {
    const admin = await getAdminUser();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createServerSupabaseClient();

    const { data: orders, error } = await supabase
      .from("orders")
      .select(`
        id,
        user_id,
        quantity,
        unit_price,
        tier_fee,
        server_tier,
        discount_amount,
        discount_percentage,
        total_price,
        promo_code,
        verification_token,
        payment_slip_url,
        status,
        admin_notes,
        created_at,
        processed_at,
        user:users(id, phone, name),
        package:packages(id, name, duration_days),
        server:servers(id, name, flag, server_tier)
      `)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Fetch orders error:", error);
      return NextResponse.json(
        { error: "Failed to fetch orders" },
        { status: 500 }
      );
    }

    return NextResponse.json({ orders: orders || [] });
  } catch (error) {
    console.error("Get orders error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
