import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase";
import bcrypt from "bcryptjs";
import { checkRateLimit, PASSWORD_RESET_LIMIT } from "@/lib/rate-limiter";

export async function POST(request: NextRequest) {
  try {
    const { phone, newPassword } = await request.json();

    // Validate inputs
    if (!phone || phone.length < 9) {
      return NextResponse.json(
        { error: "Invalid phone number" },
        { status: 400 }
      );
    }

    // Rate limiting - 3 password reset attempts per 30 minutes per phone
    const formattedPhoneForLimit = `94${phone}`;
    const rateLimit = checkRateLimit("password-reset", formattedPhoneForLimit, PASSWORD_RESET_LIMIT);
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: rateLimit.message },
        { status: 429 }
      );
    }

    if (!newPassword || newPassword.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }

    const formattedPhone = `94${phone}`;
    const supabase = createServerSupabaseClient();

    // Check if user exists
    const { data: user } = await supabase
      .from("users")
      .select("id")
      .eq("phone", formattedPhone)
      .single();

    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    // Hash new password
    const passwordHash = await bcrypt.hash(newPassword, 12);

    // Update password
    const { error: updateError } = await supabase
      .from("users")
      .update({ password_hash: passwordHash })
      .eq("phone", formattedPhone);

    if (updateError) {
      console.error("Error updating password:", updateError);
      return NextResponse.json(
        { error: "Failed to update password" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Password reset successful",
    });

  } catch (error) {
    console.error("Reset password error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
