import { NextResponse } from "next/server";
import { getAdminUser } from "@/lib/admin-auth";
import { createServerSupabaseClient } from "@/lib/supabase";

// GET - Get dashboard stats
export async function GET() {
  try {
    const admin = await getAdminUser();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createServerSupabaseClient();

    // Get counts
    const [usersResult, packagesResult, postsResult, serversResult] = await Promise.all([
      supabase.from("users").select("id", { count: "exact", head: true }),
      supabase.from("packages").select("id", { count: "exact", head: true }).eq("is_active", true),
      supabase.from("posts").select("id", { count: "exact", head: true }).eq("is_published", true),
      supabase.from("servers").select("id", { count: "exact", head: true }).neq("status", "offline"),
    ]);

    // Get recent users
    const { data: recentUsers } = await supabase
      .from("users")
      .select("id, phone, name, created_at, is_active")
      .order("created_at", { ascending: false })
      .limit(5);

    // Get recent posts
    const { data: recentPosts } = await supabase
      .from("posts")
      .select("id, title, is_published, created_at")
      .order("created_at", { ascending: false })
      .limit(5);

    return NextResponse.json({
      stats: {
        totalUsers: usersResult.count || 0,
        activePackages: packagesResult.count || 0,
        publishedPosts: postsResult.count || 0,
        activeServers: serversResult.count || 0,
      },
      recentUsers: recentUsers || [],
      recentPosts: recentPosts || [],
    });
  } catch (error) {
    console.error("Get stats error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
