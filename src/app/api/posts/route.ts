import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase";

// GET - Get all published posts (public)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const tag = searchParams.get("tag");

    const supabase = createServerSupabaseClient();
    let query = supabase
      .from("posts")
      .select("*")
      .eq("is_published", true)
      .order("published_at", { ascending: false });

    // Filter by tag if provided
    if (tag && tag !== "All") {
      query = query.contains("tags", [tag]);
    }

    const { data: posts, error } = await query;

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Get unique tags from all posts for filter options
    const { data: allPosts } = await supabase
      .from("posts")
      .select("tags")
      .eq("is_published", true);

    const allTags = new Set<string>();
    allPosts?.forEach((post) => {
      post.tags?.forEach((t: string) => allTags.add(t));
    });

    return NextResponse.json({
      posts: posts || [],
      tags: ["All", ...Array.from(allTags).sort()],
    });
  } catch (error) {
    console.error("Get posts error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
