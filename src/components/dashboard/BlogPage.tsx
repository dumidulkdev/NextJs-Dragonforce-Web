"use client";

import { useState, useEffect } from "react";
import { Calendar, Clock, ArrowRight, X, Loader2 } from "lucide-react";
import type { Post } from "@/lib/supabase";

export default function BlogPage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [tags, setTags] = useState<string[]>(["All"]);
  const [selectedTag, setSelectedTag] = useState("All");
  const [loading, setLoading] = useState(true);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);

  useEffect(() => {
    fetchPosts();
  }, [selectedTag]);

  const fetchPosts = async () => {
    try {
      const url =
        selectedTag === "All"
          ? "/api/posts"
          : `/api/posts?tag=${encodeURIComponent(selectedTag)}`;
      const response = await fetch(url);
      const data = await response.json();
      setPosts(data.posts || []);
      if (data.tags) {
        setTags(data.tags);
      }
    } catch (error) {
      console.error("Failed to fetch posts:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const estimateReadTime = (content: string | null) => {
    if (!content) return "1 min read";
    const words = content.split(/\s+/).length;
    const minutes = Math.ceil(words / 200);
    return `${minutes} min read`;
  };

  return (
    <div className="space-y-4 sm:space-y-6 md:space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl md:text-3xl font-bold mb-2">Blog</h1>
        <p className="text-gray-400 text-sm sm:text-base">
          Tutorials, guides, and latest news about V2Ray
        </p>
      </div>

      {/* Categories */}
      <div className="flex flex-wrap gap-2 sm:gap-3">
        {tags.map((tag) => (
          <button
            key={tag}
            onClick={() => setSelectedTag(tag)}
            className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-medium transition-all ${
              selectedTag === tag
                ? "bg-emerald-500 text-white"
                : "bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white"
            }`}
          >
            {tag}
          </button>
        ))}
      </div>

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
        </div>
      )}

      {/* Empty State */}
      {!loading && posts.length === 0 && (
        <div className="text-center py-12">
          <div className="text-6xl mb-4">📝</div>
          <h3 className="text-xl font-semibold mb-2">No Posts Yet</h3>
          <p className="text-gray-400">
            {selectedTag === "All"
              ? "Check back later for new content!"
              : `No posts found with tag "${selectedTag}"`}
          </p>
        </div>
      )}

      {/* Blog Grid */}
      {!loading && posts.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          {posts.map((post) => (
            <article
              key={post.id}
              onClick={() => setSelectedPost(post)}
              className="glass rounded-xl sm:rounded-2xl overflow-hidden card-3d group cursor-pointer"
            >
              {/* Image */}
              <div className="h-32 sm:h-40 md:h-48 bg-gradient-to-br from-emerald-500/30 to-teal-500/30 relative">
                {post.cover_image ? (
                  <img
                    src={post.cover_image}
                    alt={post.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-4xl sm:text-5xl md:text-6xl opacity-30">
                      📝
                    </span>
                  </div>
                )}
                {post.tags && post.tags.length > 0 && (
                  <div className="absolute top-3 sm:top-4 left-3 sm:left-4 flex flex-wrap gap-1">
                    {post.tags.slice(0, 2).map((tag) => (
                      <span
                        key={tag}
                        className="px-2 sm:px-3 py-0.5 sm:py-1 rounded-full bg-emerald-500/80 text-[10px] sm:text-xs font-medium"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="p-4 sm:p-6">
                <div className="flex items-center gap-3 sm:gap-4 text-gray-400 text-xs sm:text-sm mb-2 sm:mb-3">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3 sm:w-4 sm:h-4" />
                    {formatDate(post.published_at || post.created_at)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3 sm:w-4 sm:h-4" />
                    {estimateReadTime(post.content)}
                  </span>
                </div>

                <h2 className="text-base sm:text-lg md:text-xl font-semibold mb-2 group-hover:text-emerald-400 transition-colors line-clamp-2">
                  {post.title}
                </h2>
                <p className="text-gray-400 text-xs sm:text-sm mb-3 sm:mb-4 line-clamp-2">
                  {post.excerpt || post.content?.slice(0, 150)}
                </p>

                <button className="flex items-center gap-2 text-emerald-400 text-xs sm:text-sm font-medium group-hover:gap-3 transition-all">
                  Read More
                  <ArrowRight className="w-3 h-3 sm:w-4 sm:h-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Post Detail Modal */}
      {selectedPost && (
        <div
          className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
          onClick={() => setSelectedPost(null)}
        >
          <div
            className="bg-[#0d1410] border border-gray-800 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="sticky top-0 bg-[#0d1410] border-b border-gray-800 p-4 sm:p-6 flex items-center justify-between">
              <div className="flex flex-wrap gap-2">
                {selectedPost.tags?.map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-medium"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <button
                onClick={() => setSelectedPost(null)}
                className="p-2 hover:bg-white/10 rounded-xl transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Cover Image */}
            {selectedPost.cover_image && (
              <div className="h-48 sm:h-64 w-full">
                <img
                  src={selectedPost.cover_image}
                  alt={selectedPost.title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            {/* Content */}
            <div className="p-4 sm:p-6">
              <div className="flex items-center gap-4 text-gray-400 text-sm mb-4">
                <span className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  {formatDate(selectedPost.published_at || selectedPost.created_at)}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  {estimateReadTime(selectedPost.content)}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold mb-6">
                {selectedPost.title}
              </h1>

              <div className="prose prose-invert prose-emerald max-w-none">
                <div className="text-gray-300 whitespace-pre-wrap leading-relaxed">
                  {selectedPost.content}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
