import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase";

// POST - Validate promo code
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { promoCode, serverTier } = body;

    if (!promoCode) {
      return NextResponse.json({
        valid: false,
        discount_percentage: 0,
        message: "Promo code is required",
      });
    }

    const supabase = createServerSupabaseClient();

    // Look for active offers with matching promo code (case-insensitive)
    const now = new Date().toISOString();
    const { data: offer, error } = await supabase
      .from("offers")
      .select("id, title, promo_code, discount_percentage, valid_till, is_active, server_tier_restriction, benefit_type, duration_override_days")
      .ilike("promo_code", promoCode.trim())
      .eq("is_active", true)
      .single();

    if (error || !offer) {
      console.log("Promo validation error:", error, "Code:", promoCode);
      return NextResponse.json({
        valid: false,
        discount_percentage: 0,
        message: "Invalid promo code",
      });
    }

    // Check if offer has expired
    if (offer.valid_till && new Date(offer.valid_till) < new Date(now)) {
      return NextResponse.json({
        valid: false,
        discount_percentage: 0,
        message: "This promo code has expired",
      });
    }

    // Check server tier restriction
    const tierRestriction = offer.server_tier_restriction || "all";
    if (serverTier && tierRestriction !== "all" && tierRestriction !== serverTier) {
      const tierNames: Record<string, string> = {
        lowend: "Low-End",
        highend: "High-End",
        torrent: "Torrent"
      };
      return NextResponse.json({
        valid: false,
        discount_percentage: 0,
        message: `This promo code is only valid for ${tierNames[tierRestriction] || tierRestriction} servers`,
      });
    }

    const benefitType = offer.benefit_type || "promotion";

    // Special handling for two-year validity: keep price, extend duration
    if (benefitType === "two_year_validity") {
      if (tierRestriction !== "highend") {
        return NextResponse.json({
          valid: false,
          discount_percentage: 0,
          message: "This promo applies only to High-End servers",
        });
      }

      return NextResponse.json({
        valid: true,
        discount_percentage: 0,
        duration_override_days: offer.duration_override_days || 365,
        benefit_type: benefitType,
        server_tier_restriction: tierRestriction,
        message: `Promo applied: 2 years validity for the 1-year price (${offer.title})`,
      });
    }

    // Default: discount-based offer
    if (!offer.discount_percentage || offer.discount_percentage <= 0) {
      return NextResponse.json({
        valid: false,
        discount_percentage: 0,
        message: "This promo code has no discount attached",
      });
    }

    return NextResponse.json({
      valid: true,
      discount_percentage: offer.discount_percentage,
      benefit_type: benefitType,
      server_tier_restriction: tierRestriction,
      message: `${offer.discount_percentage}% discount from "${offer.title}"`,
    });
  } catch (error) {
    console.error("Validate promo error:", error);
    return NextResponse.json(
      {
        valid: false,
        discount_percentage: 0,
        message: "Failed to validate promo code",
      },
      { status: 500 }
    );
  }
}
