import { NextResponse } from "next/server";
import { getAdminUser } from "@/lib/admin-auth";
import { createServerSupabaseClient } from "@/lib/supabase";
import { sendUserOrderStatusNotification } from "@/lib/sms-notify";

// GET - Get single order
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

    const { data: order, error } = await supabase
      .from("orders")
      .select(`
        id,
        user_id,
        package_id,
        server_id,
        quantity,
        unit_price,
        tier_fee,
        server_tier,
        discount_amount,
        discount_percentage,
        total_price,
        promo_code,
        duration_override_days,
        applied_benefit_type,
        verification_token,
        payment_slip_url,
        status,
        admin_notes,
        created_at,
        processed_at,
        user:users(id, phone, name),
        package:packages(id, name, duration_days, price),
        server:servers(id, name, flag, server_tier)
      `)
      .eq("id", id)
      .single();

    if (error) {
      console.error("Fetch order error:", error);
      return NextResponse.json(
        { error: "Order not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ order });
  } catch (error) {
    console.error("Get order error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// PUT - Update order status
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
    const { status, admin_notes, configs } = body;

    // Validate status
    if (status && !["pending", "approved", "rejected"].includes(status)) {
      return NextResponse.json(
        { error: "Invalid status. Must be pending, approved, or rejected" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Get order details first
    const { data: existingOrder, error: fetchError } = await supabase
      .from("orders")
      .select(`
        id,
        user_id,
        server_id,
        duration_override_days,
        applied_benefit_type,
        package:packages(duration_days)
      `)
      .eq("id", id)
      .single();

    if (fetchError || !existingOrder) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // If approving with configs, save them first
    if (status === "approved" && configs && Array.isArray(configs)) {
      // Calculate expiry date based on package duration
      // Handle both array and object responses from Supabase join
      const packageData = Array.isArray(existingOrder.package)
        ? existingOrder.package[0]
        : existingOrder.package;
      const durationDays = packageData?.duration_days || 30;
      const rawExtraDays = existingOrder.duration_override_days || 0;
      const extraDays = existingOrder.applied_benefit_type === "two_year_validity"
        ? Math.min(rawExtraDays || durationDays, durationDays)
        : rawExtraDays;
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + durationDays + extraDays);

      // Prepare config records
      const configRecords = configs.map((config: { name: string; type: string; data: string; panelEmail: string }) => ({
        user_id: existingOrder.user_id,
        order_id: id,
        server_id: existingOrder.server_id,
        config_name: config.name,
        config_type: config.type,
        config_data: config.data,
        panel_email: config.panelEmail, // Email used in 3X-UI panel for traffic tracking
        is_active: true,
        expires_at: expiresAt.toISOString(),
      }));

      // Insert configs
      const { error: configError } = await supabase
        .from("configs")
        .insert(configRecords);

      if (configError) {
        console.error("Insert configs error:", configError);
        return NextResponse.json(
          { error: "Failed to save configs: " + configError.message },
          { status: 500 }
        );
      }
    }

    // Build update object
    const updateData: Record<string, unknown> = {};
    if (status) {
      updateData.status = status;
      if (status === "approved" || status === "rejected") {
        updateData.processed_at = new Date().toISOString();
      }
    }
    if (admin_notes !== undefined) {
      updateData.admin_notes = admin_notes;
    }

    const { data: order, error } = await supabase
      .from("orders")
      .update(updateData)
      .eq("id", id)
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
        duration_override_days,
        applied_benefit_type,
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
      .single();

    if (error) {
      console.error("Update order error:", error);
      return NextResponse.json(
        { error: "Failed to update order" },
        { status: 500 }
      );
    }

    if (status === "approved" || status === "rejected") {
      const userData = Array.isArray(order.user) ? order.user[0] : order.user;
      const packageData = Array.isArray(order.package) ? order.package[0] : order.package;
      const serverData = Array.isArray(order.server) ? order.server[0] : order.server;

      let userPhone = userData?.phone;
      let userName = userData?.name ?? null;
      let packageName = packageData?.name;
      let serverName = serverData?.name;
      let serverTier = serverData?.server_tier || order.server_tier || "lowend";

      // Fallback fetches when joined data isn't returned
      if (!userPhone) {
        const { data: userRow } = await supabase
          .from("users")
          .select("phone, name")
          .eq("id", order.user_id)
          .single();
        userPhone = userRow?.phone;
        userName = userName ?? userRow?.name ?? null;
      }

      if (!packageName && order.package_id) {
        const { data: packageRow } = await supabase
          .from("packages")
          .select("name")
          .eq("id", order.package_id)
          .single();
        packageName = packageRow?.name;
      }

      if ((!serverName || !serverTier) && order.server_id) {
        const { data: serverRow } = await supabase
          .from("servers")
          .select("name, server_tier")
          .eq("id", order.server_id)
          .single();
        serverName = serverName || serverRow?.name;
        serverTier = serverTier || serverRow?.server_tier || "lowend";
      }

      if (userPhone) {
        sendUserOrderStatusNotification(
          {
            orderId: order.id,
            userPhone,
            userName,
            packageName: packageName || "Package",
            serverName: serverName || "Server",
            serverTier,
            quantity: order.quantity,
            totalPrice: order.total_price,
            verificationToken: order.verification_token,
            adminNotes: order.admin_notes,
          },
          status
        ).catch((err) => {
          console.error("Failed to send user status SMS:", err);
        });
      } else {
        console.warn("User phone not found for order status SMS:", order.id);
      }
    }

    return NextResponse.json({ order, message: "Order updated successfully" });
  } catch (error) {
    console.error("Update order error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
