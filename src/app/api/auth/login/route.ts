import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { checkRateLimit, LOGIN_LIMIT } from "@/lib/rate-limiter";

export async function POST(request: NextRequest) {
  try {
    const { phone, password } = await request.json();

    // Validate inputs
    if (!phone || phone.length < 9) {
      return NextResponse.json(
        { error: "Invalid phone number" },
        { status: 400 }
      );
    }

    // Rate limiting - 5 attempts per 15 minutes per phone
    const formattedPhoneForLimit = `94${phone}`;
    const rateLimit = checkRateLimit("login", formattedPhoneForLimit, LOGIN_LIMIT);
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: rateLimit.message },
        { status: 429 }
      );
    }

    if (!password || password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }

    const formattedPhone = `94${phone}`;
    const supabase = createServerSupabaseClient();

    // Get user by phone
    const { data: user, error: userError } = await supabase
      .from("users")
      .select("*")
      .eq("phone", formattedPhone)
      .single();

    if (userError || !user) {
      return NextResponse.json(
        { error: "Invalid phone number or password" },
        { status: 401 }
      );
    }

    // Check if user has a password set
    if (!user.password_hash) {
      return NextResponse.json(
        { error: "Account not set up. Please register first." },
        { status: 401 }
      );
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);

    if (!isValidPassword) {
      return NextResponse.json(
        { error: "Invalid phone number or password" },
        { status: 401 }
      );
    }

    // Check if user is active
    if (!user.is_active) {
      return NextResponse.json(
        { error: "Account is disabled. Please contact support." },
        { status: 401 }
      );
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
      message: "Login successful",
      user: {
        id: user.id,
        phone: user.phone,
        name: user.name,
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
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
