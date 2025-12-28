import { NextRequest, NextResponse } from "next/server";
import { getAdminUser } from "@/lib/admin-auth";
import { createServerSupabaseClient } from "@/lib/supabase";
import { sendOfferAnnouncement } from "@/lib/wasender";

// GET - Get all offers (admin)
export async function GET() {
  try {
    const admin = await getAdminUser();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createServerSupabaseClient();
    const { data: offers, error } = await supabase
      .from("offers")
      .select("*")
      .order("priority", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ offers: offers || [] });
  } catch (error) {
    console.error("Get offers error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST - Create new offer
export async function POST(request: NextRequest) {
  try {
    const admin = await getAdminUser();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
      title,
      description,
      offer_type,
      benefit_type,
      discount_percentage,
      promo_code,
      server_tier_restriction,
      image_url,
      background_color,
      valid_from,
      valid_till,
      is_active,
      priority,
      click_url,
      duration_override_days,
    } = body;

    if (!title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

    const supabase = createServerSupabaseClient();

    const normalizedBenefit = benefit_type || offer_type || "promotion";
    const normalizedTier = normalizedBenefit === "two_year_validity"
      ? "highend"
      : server_tier_restriction || "all";
    const normalizedDurationOverride = normalizedBenefit === "two_year_validity"
      ? duration_override_days || 365
      : duration_override_days || null;

    const { data: offer, error } = await supabase
      .from("offers")
      .insert({
        title,
        description: description || null,
        offer_type: offer_type || "promotion",
        benefit_type: normalizedBenefit,
        discount_percentage: discount_percentage || null,
        promo_code: promo_code || null,
        server_tier_restriction: normalizedTier,
        image_url: image_url || null,
        background_color: background_color || "#10b981",
        valid_from: valid_from || new Date().toISOString(),
        valid_till: valid_till || null,
        is_active: is_active ?? true,
        priority: priority || 0,
        click_url: click_url || null,
        duration_override_days: normalizedDurationOverride,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Fire-and-forget WhatsApp announcement; do not block response
    sendOfferAnnouncement({
      title,
      description,
      discount_percentage,
      promo_code,
      valid_from,
      valid_till,
      click_url,
    }).catch((err) => {
      console.error("Offer announcement failed", err);
    });

    return NextResponse.json({ offer }, { status: 201 });
  } catch (error) {
    console.error("Create offer error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
