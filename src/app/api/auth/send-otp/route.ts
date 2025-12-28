import { NextRequest, NextResponse } from "next/server";
import { otpStore } from "@/lib/otp-store";
import { checkRateLimit, OTP_SEND_LIMIT } from "@/lib/rate-limiter";

export async function POST(request: NextRequest) {
  try {
    const { phone } = await request.json();

    if (!phone || phone.length < 9) {
      return NextResponse.json(
        { error: "Invalid phone number" },
        { status: 400 }
      );
    }

    // Rate limiting - 3 OTP requests per 5 minutes per phone
    const formattedPhoneForLimit = `94${phone}`;
    const rateLimit = checkRateLimit("otp-send", formattedPhoneForLimit, OTP_SEND_LIMIT);
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: rateLimit.message },
        { status: 429 }
      );
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Format phone number for Sri Lanka
    const formattedPhone = `94${phone}`;

    // Store OTP with 5-minute expiry
    otpStore.set(formattedPhone, otp, 5);

    // Send SMS via Text.lk API
    const response = await fetch("https://app.text.lk/api/v3/sms/send", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.TEXTLK_API_KEY}`,
        "Content-Type": "application/json",
        "Accept": "application/json",
      },
      body: JSON.stringify({
        recipient: formattedPhone,
        sender_id: process.env.TEXTLK_SENDER_ID || "DragonForce",
        type: "plain",
        message: `Your DragonForce verification code is: ${otp}. Valid for 5 minutes.`,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      console.error("SMS API Error:", result);
      return NextResponse.json(
        { error: "Failed to send OTP" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "OTP sent successfully"
    });

  } catch (error) {
    console.error("Send OTP Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
