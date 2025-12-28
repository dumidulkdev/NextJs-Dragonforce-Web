import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase";

export async function POST(request: NextRequest) {
  try {
    const { phone } = await request.json();

    if (!phone || phone.length < 9) {
      return NextResponse.json(
        { error: "Invalid phone number" },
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

    return NextResponse.json({
      exists: !!user,
    });

  } catch (error) {
    console.error("Check user error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
