import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase";

export async function GET(request: NextRequest) {
  try {
    const sessionToken = request.cookies.get("session_token")?.value;

    if (!sessionToken) {
      return NextResponse.json({ user: null }, { status: 200 });
    }

    const supabase = createServerSupabaseClient();

    // Get session with user data
    const { data: session, error } = await supabase
      .from("sessions")
      .select(`
        *,
        users (
          id,
          phone,
          name,
          is_active,
          created_at
        )
      `)
      .eq("token", sessionToken)
      .gt("expires_at", new Date().toISOString())
      .single();

    if (error || !session) {
      // Invalid or expired session - clear cookie
      const response = NextResponse.json({ user: null }, { status: 200 });
      response.cookies.delete("session_token");
      return response;
    }

    return NextResponse.json({
      user: session.users,
    });

  } catch (error) {
    console.error("Session Error:", error);
    return NextResponse.json({ user: null }, { status: 200 });
  }
}

// Logout endpoint
export async function DELETE(request: NextRequest) {
  try {
    const sessionToken = request.cookies.get("session_token")?.value;

    if (sessionToken) {
      const supabase = createServerSupabaseClient();

      // Delete session from database
      await supabase
        .from("sessions")
        .delete()
        .eq("token", sessionToken);
    }

    const response = NextResponse.json({ success: true });
    response.cookies.delete("session_token");
    return response;

  } catch (error) {
    console.error("Logout Error:", error);
    const response = NextResponse.json({ success: true });
    response.cookies.delete("session_token");
    return response;
  }
}
