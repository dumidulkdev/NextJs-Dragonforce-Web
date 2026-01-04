import { NextRequest, NextResponse } from "next/server";
import { otpStore } from "@/lib/otp-store";
import { createServerSupabaseClient } from "@/lib/supabase";
import { randomBytes } from "crypto";
import { checkRateLimit, OTP_VERIFY_LIMIT } from "@/lib/rate-limiter";

export async function POST(request: NextRequest) {
  try {
    const { phone, otp } = await request.json();

    if (!phone || phone.length < 9) {
      return NextResponse.json(
        { error: "Invalid phone number" },
        { status: 400 }
      );
    }

    // Rate limiting - 5 verification attempts per 5 minutes per phone
    const formattedPhoneForLimit = `94${phone}`;
    const rateLimit = checkRateLimit("otp-verify", formattedPhoneForLimit, OTP_VERIFY_LIMIT);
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
    const verification = otpStore.verify(formattedPhone, otp);

    if (!verification.valid) {
      return NextResponse.json(
        { error: verification.error },
        { status: 400 }
      );
    }

    // OTP verified - now save/get user from Supabase
    const supabase = createServerSupabaseClient();

    // Check if user exists
    const { data: existingUser } = await supabase
      .from("users")
      .select("*")
      .eq("phone", formattedPhone)
      .single();

    let user;

    if (!existingUser) {
      // Create new user
      const { data: newUser, error: createError } = await supabase
        .from("users")
        .insert({
          phone: formattedPhone,
          name: null,
          is_active: true,
        })
        .select()
        .single();

      if (createError) {
        console.error("Error creating user:", createError);
        return NextResponse.json(
          { error: "Failed to create user account" },
          { status: 500 }
        );
      }
      user = newUser;
    } else {
      user = existingUser;
    }

    // Create session token
    const sessionToken = randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

    // Save session to database
    const { error: sessionError } = await supabase.from("sessions").insert({
      user_id: user.id,
      token: sessionToken,
      expires_at: expiresAt.toISOString(),
    });

    if (sessionError) {
      console.error("Error creating session:", sessionError);
      return NextResponse.json(
        { error: "Failed to create session" },
        { status: 500 }
      );
    }

    // Create response with session cookie
    const response = NextResponse.json({
      success: true,
      message: "Phone verified successfully",
      user: {
        id: user.id,
        phone: user.phone,
        name: user.name,
        verified: true,
      },
    });

    // Set HTTP-only cookie for session
    response.cookies.set("session_token", sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      expires: expiresAt,
      path: "/",
    });

    return response;

  } catch (error) {
    console.error("Verify OTP Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
