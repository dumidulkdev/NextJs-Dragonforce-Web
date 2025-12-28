import { NextRequest, NextResponse } from "next/server";
import { otpStore } from "@/lib/otp-store";
import { createServerSupabaseClient } from "@/lib/supabase";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { checkRateLimit, REGISTER_LIMIT, getClientIP } from "@/lib/rate-limiter";

export async function POST(request: NextRequest) {
  try {
    const { phone, password, name, otp } = await request.json();

    // Rate limiting - 3 registrations per hour per IP
    const clientIP = getClientIP(request);
    const rateLimit = checkRateLimit("register", clientIP, REGISTER_LIMIT);
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: rateLimit.message },
        { status: 429 }
      );
    }

    // Validate inputs
    if (!name || name.trim().length < 2) {
      return NextResponse.json(
        { error: "Name is required (at least 2 characters)" },
        { status: 400 }
      );
    }

    if (!phone || phone.length < 9) {
      return NextResponse.json(
        { error: "Invalid phone number" },
        { status: 400 }
      );
    }

    if (!password || password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters" },
        { status: 400 }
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

    // Check if user already exists
    const { data: existingUser } = await supabase
      .from("users")
      .select("id")
      .eq("phone", formattedPhone)
      .single();

    if (existingUser) {
      return NextResponse.json(
        { error: "An account with this phone number already exists" },
        { status: 400 }
      );
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    // Create new user
    const { data: newUser, error: createError } = await supabase
      .from("users")
      .insert({
        phone: formattedPhone,
        password_hash: passwordHash,
        name: name.trim(),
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

    // Create session token
    const sessionToken = randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

    // Save session to database
    const { error: sessionError } = await supabase.from("sessions").insert({
      user_id: newUser.id,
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
      message: "Registration successful",
      user: {
        id: newUser.id,
        phone: newUser.phone,
        name: newUser.name,
      },
    });

    // Set HTTP-only cookie for session
    response.cookies.set({
      name: "session_token",
      value: sessionToken,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      expires: expiresAt,
    });

    return response;

  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
