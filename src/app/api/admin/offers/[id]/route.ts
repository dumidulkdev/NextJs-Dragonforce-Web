import { NextRequest, NextResponse } from "next/server";
import { getAdminUser } from "@/lib/admin-auth";
import { createServerSupabaseClient } from "@/lib/supabase";

// GET - Get single offer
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
    const { data: offer, error } = await supabase
      .from("offers")
      .select("*")
      .eq("id", id)
      .single();

    if (error) {
      return NextResponse.json({ error: "Offer not found" }, { status: 404 });
    }

    return NextResponse.json({ offer });
  } catch (error) {
    console.error("Get offer error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// PUT - Update offer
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
      .update({
        title,
        description,
        offer_type,
        benefit_type: normalizedBenefit,
        discount_percentage,
        promo_code,
        server_tier_restriction: normalizedTier,
        image_url,
        background_color,
        valid_from,
        valid_till,
        is_active,
        priority,
        click_url,
        duration_override_days: normalizedDurationOverride,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ offer });
  } catch (error) {
    console.error("Update offer error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// DELETE - Delete offer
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
    const { error } = await supabase.from("offers").delete().eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete offer error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
