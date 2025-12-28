import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase";

// GET - Get all active packages (public)
export async function GET() {
  try {
    const supabase = createServerSupabaseClient();
    const { data: packages, error } = await supabase
      .from("packages")
      .select("*")
      .eq("is_active", true)
      .order("price", { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ packages: packages || [] });
  } catch (error) {
    console.error("Get packages error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
