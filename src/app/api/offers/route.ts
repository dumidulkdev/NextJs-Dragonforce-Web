import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase";

// GET - Get active offers for public display (no auth required)
export async function GET() {
  try {
    const supabase = createServerSupabaseClient();
    const now = new Date().toISOString();

    const { data: offers, error } = await supabase
      .from("offers")
      .select("id, title, description, offer_type, discount_percentage, promo_code, image_url, background_color, valid_till, click_url, priority")
      .eq("is_active", true)
      .or(`valid_till.is.null,valid_till.gt.${now}`)
      .lte("valid_from", now)
      .order("priority", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Get offers error:", error);
      return NextResponse.json({ offers: [] });
    }

    return NextResponse.json({ offers: offers || [] });
  } catch (error) {
    console.error("Get offers error:", error);
    return NextResponse.json({ offers: [] });
  }
}
