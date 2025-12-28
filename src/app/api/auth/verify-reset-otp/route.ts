import { NextRequest, NextResponse } from "next/server";
import { otpStore } from "@/lib/otp-store";
import { createServerSupabaseClient } from "@/lib/supabase";
import { checkRateLimit, OTP_VERIFY_LIMIT } from "@/lib/rate-limiter";

export async function POST(request: NextRequest) {
  try {
    const { phone, otp } = await request.json();

    // Validate inputs
    if (!phone || phone.length < 9) {
      return NextResponse.json(
        { error: "Invalid phone number" },
        { status: 400 }
      );
    }

    // Rate limiting - 5 verification attempts per 5 minutes per phone
    const formattedPhoneForLimit = `94${phone}`;
    const rateLimit = checkRateLimit("reset-otp-verify", formattedPhoneForLimit, OTP_VERIFY_LIMIT);
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: rateLimit.message },
        { status: 429 }
      );
    }

    if (!otp || otp.length !== 6) {
      return NextResponse.json(
        { error: "Invalid OTP" },
        { status: 400 }
      );
    }

    const formattedPhone = `94${phone}`;

    // Verify OTP
    const verification = otpStore.verify(formattedPhone, otp);

    if (!verification.valid) {
      return NextResponse.json(
        { error: verification.error },
        { status: 400 }
      );
    }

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

    // OTP verified - user can now set new password
    return NextResponse.json({
      success: true,
      message: "OTP verified",
      verified: true,
    });

  } catch (error) {
    console.error("Verify reset OTP error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
