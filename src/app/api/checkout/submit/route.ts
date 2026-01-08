import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase";
import { getAuthUser } from "@/lib/admin-auth";
import { sendAdminOrderNotification, sendUserOrderPlacedNotification } from "@/lib/sms-notify";

// POST - Submit order
export async function POST(request: NextRequest) {
  try {
    // Get authenticated user
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();

    const packageId = formData.get("packageId") as string;
    const serverId = formData.get("serverId") as string;
    const quantity = parseInt(formData.get("quantity") as string) || 1;
    const unitPrice = parseFloat(formData.get("unitPrice") as string) || 0;
    const tierFee = parseFloat(formData.get("tierFee") as string) || 0;
    const serverTier = formData.get("serverTier") as string || "lowend";
    const discountAmount = parseFloat(formData.get("discountAmount") as string) || 0;
    const discountPercentage = parseInt(formData.get("discountPercentage") as string) || 0;
    const totalPrice = parseFloat(formData.get("totalPrice") as string) || 0;
    const verificationToken = formData.get("verificationToken") as string;
    const promoCode = formData.get("promoCode") as string | null;
    const durationOverrideDays = parseInt(formData.get("durationOverrideDays") as string) || null;
    const benefitType = formData.get("benefitType") as string | null;
    const paymentSlip = formData.get("paymentSlip") as File | null;

    // Validation
    if (!packageId || !serverId || !verificationToken) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    if (!paymentSlip) {
      return NextResponse.json(
        { error: "Payment slip is required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Verify package exists
    const { data: pkg, error: pkgError } = await supabase
      .from("packages")
      .select("id, name, price")
      .eq("id", packageId)
      .single();

    if (pkgError || !pkg) {
      return NextResponse.json(
        { error: "Invalid package" },
        { status: 400 }
      );
    }

    // Verify server exists
    const { data: server, error: serverError } = await supabase
      .from("servers")
      .select("id, name, server_tier")
      .eq("id", serverId)
      .single();

    if (serverError || !server) {
      return NextResponse.json(
        { error: "Invalid server" },
        { status: 400 }
      );
    }

    // Validate promo code tier restriction server-side
    if (promoCode) {
      const { data: offer, error: offerError } = await supabase
        .from("offers")
        .select("id, promo_code, discount_percentage, valid_till, is_active, server_tier_restriction, benefit_type, duration_override_days")
        .ilike("promo_code", promoCode.trim())
        .eq("is_active", true)
        .single();

      if (offerError || !offer) {
        return NextResponse.json(
          { error: "Invalid promo code" },
          { status: 400 }
        );
      }

      // Check if offer has expired
      if (offer.valid_till && new Date(offer.valid_till) < new Date()) {
        return NextResponse.json(
          { error: "This promo code has expired" },
          { status: 400 }
        );
      }

      // Check server tier restriction
      const tierRestriction = offer.server_tier_restriction || "all";
      const actualServerTier = server.server_tier || "lowend";

      if (tierRestriction !== "all" && tierRestriction !== actualServerTier) {
        const tierNames: Record<string, string> = {
          lowend: "Low-End",
          highend: "High-End",
          torrent: "Torrent"
        };
        return NextResponse.json(
          { error: `This promo code is only valid for ${tierNames[tierRestriction] || tierRestriction} servers` },
          { status: 400 }
        );
      }

      const benefit = offer.benefit_type || "promotion";

      if (benefit === "two_year_validity") {
        const expectedDuration = offer.duration_override_days || 365;
        if (durationOverrideDays !== expectedDuration) {
          return NextResponse.json(
            { error: "Invalid duration override applied" },
            { status: 400 }
          );
        }
      } else {
        // Verify discount percentage matches
        if ((offer.discount_percentage || 0) !== discountPercentage) {
          return NextResponse.json(
            { error: "Invalid discount applied" },
            { status: 400 }
          );
        }
      }
    }

    // Upload payment slip to Supabase Storage
    const fileExt = paymentSlip.name.split(".").pop();
    const fileName = `${user.id}/${Date.now()}.${fileExt}`;

    // Convert File to ArrayBuffer then to Uint8Array
    const arrayBuffer = await paymentSlip.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);

    const { error: uploadError } = await supabase.storage
      .from("payment-slips")
      .upload(fileName, uint8Array, {
        contentType: paymentSlip.type,
        upsert: false,
      });

    if (uploadError) {
      console.error("Upload error:", uploadError);
      return NextResponse.json(
        { error: "Failed to upload payment slip" },
        { status: 500 }
      );
    }

    // Get public URL for the payment slip
    const { data: urlData } = supabase.storage
      .from("payment-slips")
      .getPublicUrl(fileName);

    // Create order
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert({
        user_id: user.id,
        package_id: packageId,
        server_id: serverId,
        quantity,
        unit_price: unitPrice,
        tier_fee: tierFee,
        server_tier: serverTier,
        discount_amount: discountAmount,
        discount_percentage: discountPercentage,
        total_price: totalPrice,
        promo_code: promoCode || null,
        duration_override_days: durationOverrideDays,
        applied_benefit_type: benefitType,
        verification_token: verificationToken,
        payment_slip_url: urlData.publicUrl,
        payment_slip_path: fileName,
        status: "pending",
      })
      .select()
      .single();

    if (orderError) {
      console.error("Order creation error:", orderError);
      return NextResponse.json(
        { error: "Failed to create order" },
        { status: 500 }
      );
    }

    // Send SMS notification to admin (don't block on this)
    sendAdminOrderNotification({
      orderId: order.id,
      userPhone: user.phone,
      userName: user.name,
      packageName: pkg.name,
      serverName: server.name,
      serverTier: server.server_tier || "lowend",
      quantity,
      totalPrice,
      verificationToken,
    }).catch((err) => {
      console.error("Failed to send admin notification:", err);
    });

    // Send SMS notification to user (don't block on this)
    sendUserOrderPlacedNotification({
      orderId: order.id,
      userPhone: user.phone,
      userName: user.name,
      packageName: pkg.name,
      serverName: server.name,
      serverTier: server.server_tier || "lowend",
      quantity,
      totalPrice,
      verificationToken,
    }).catch((err) => {
      console.error("Failed to send user order SMS:", err);
    });

    return NextResponse.json({
      success: true,
      message: "Order submitted successfully",
      order: {
        id: order.id,
        verification_token: verificationToken,
        status: "pending",
      },
    });
  } catch (error) {
    console.error("Submit order error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
