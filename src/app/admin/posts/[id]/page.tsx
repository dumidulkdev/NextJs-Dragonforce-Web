"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Save, Loader2, Image, Trash2, Plus, X } from "lucide-react";
import toast from "react-hot-toast";

interface Post {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string | null;
  cover_image: string | null;
  tags: string[];
  is_published: boolean;
  published_at: string | null;
  created_at: string;
}

const SUGGESTED_TAGS = ["Tutorial", "Guide", "Security", "News", "Update", "Tips"];

export default function EditPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const [formData, setFormData] = useState({
    title: "",
    content: "",
    excerpt: "",
    cover_image: "",
    tags: [] as string[],
    is_published: false,
  });

  useEffect(() => {
    fetchPost();
  }, [id]);

  const fetchPost = async () => {
    try {
      const response = await fetch(`/api/admin/posts/${id}`);
      if (!response.ok) {
        throw new Error("Post not found");
      }
      const data = await response.json();
      const post: Post = data.post;
      setFormData({
        title: post.title,
        content: post.content || "",
        excerpt: post.excerpt || "",
        cover_image: post.cover_image || "",
        tags: post.tags || [],
        is_published: post.is_published,
      });
    } catch (error) {
      toast.error("Failed to load post");
      router.push("/admin/posts");
    } finally {
      setLoading(false);
    }
  };

  const addTag = (tag: string) => {
    const trimmedTag = tag.trim();
    if (trimmedTag && !formData.tags.includes(trimmedTag)) {
      setFormData({ ...formData, tags: [...formData.tags, trimmedTag] });
    }
    setTagInput("");
  };

  const removeTag = (tagToRemove: string) => {
    setFormData({
      ...formData,
      tags: formData.tags.filter((tag) => tag !== tagToRemove),
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title) {
      toast.error("Please enter a title");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(`/api/admin/posts/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to update post");
      }

      toast.success("Post updated successfully");
      router.push("/admin/posts");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update post"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (
      !confirm(
        "Are you sure you want to delete this post? This action cannot be undone."
      )
    ) {
      return;
    }

    setDeleting(true);

    try {
      const response = await fetch(`/api/admin/posts/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to delete post");
      }

      toast.success("Post deleted successfully");
      router.push("/admin/posts");
    } catch (error) {
      toast.error("Failed to delete post");
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link
            href="/admin/posts"
            className="p-2 rounded-xl hover:bg-white/10 text-gray-400 hover:text-white transition-all"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold">Edit Post</h1>
            <p className="text-gray-400 text-sm">Update blog post details</p>
          </div>
        </div>
        <button
          onClick={handleDelete}
          disabled={deleting}
          className="p-2 rounded-xl text-red-400 hover:bg-red-500/10 transition-all disabled:opacity-50"
          title="Delete post"
        >
          {deleting ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <Trash2 className="w-5 h-5" />
          )}
        </button>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="p-6 bg-white/5 border border-gray-800 rounded-2xl space-y-5">
          {/* Title */}
          <div>
            <label className="block text-sm text-gray-400 mb-2">
              Title <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              placeholder="Enter post title..."
              className="w-full px-4 py-3 bg-transparent border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50 transition-colors text-lg"
            />
          </div>

          {/* Tags */}
          <div>
            <label className="block text-sm text-gray-400 mb-2">Tags</label>
            <div className="flex flex-wrap gap-2 mb-3">
              {formData.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-sm flex items-center gap-1"
                >
                  {tag}
                  <button
                    type="button"
                    onClick={() => removeTag(tag)}
                    className="hover:text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addTag(tagInput);
                  }
                }}
                placeholder="Add a tag..."
                className="flex-1 px-4 py-2 bg-transparent border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50 transition-colors text-sm"
              />
              <button
                type="button"
                onClick={() => addTag(tagInput)}
                className="px-3 py-2 bg-white/10 hover:bg-white/20 rounded-xl transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-wrap gap-2 mt-3">
              <span className="text-xs text-gray-500">Suggested:</span>
              {SUGGESTED_TAGS.filter((t) => !formData.tags.includes(t)).map(
                (tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => addTag(tag)}
                    className="px-2 py-0.5 rounded-full bg-white/5 text-gray-400 text-xs hover:bg-white/10 transition-colors"
                  >
                    + {tag}
                  </button>
                )
              )}
            </div>
          </div>

          {/* Cover Image URL */}
          <div>
            <label className="block text-sm text-gray-400 mb-2">
              Cover Image URL
            </label>
            <div className="flex gap-2">
              <div className="p-3 bg-white/5 border border-gray-700 rounded-xl">
                <Image className="w-5 h-5 text-gray-400" />
              </div>
              <input
                type="url"
                value={formData.cover_image}
                onChange={(e) =>
                  setFormData({ ...formData, cover_image: e.target.value })
                }
                placeholder="https://example.com/image.jpg"
                className="flex-1 px-4 py-3 bg-transparent border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50 transition-colors"
              />
            </div>
            {formData.cover_image && (
              <div className="mt-3 rounded-xl overflow-hidden border border-gray-700">
                <img
                  src={formData.cover_image}
                  alt="Cover preview"
                  className="w-full h-48 object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = "none";
                  }}
                />
              </div>
            )}
          </div>

          {/* Excerpt */}
          <div>
            <label className="block text-sm text-gray-400 mb-2">Excerpt</label>
            <textarea
              value={formData.excerpt}
              onChange={(e) =>
                setFormData({ ...formData, excerpt: e.target.value })
              }
              placeholder="Brief summary of the post..."
              rows={2}
              className="w-full px-4 py-3 bg-transparent border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50 transition-colors resize-none"
            />
          </div>

          {/* Content */}
          <div>
            <label className="block text-sm text-gray-400 mb-2">Content</label>
            <textarea
              value={formData.content}
              onChange={(e) =>
                setFormData({ ...formData, content: e.target.value })
              }
              placeholder="Write your post content here..."
              rows={12}
              className="w-full px-4 py-3 bg-transparent border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50 transition-colors resize-y font-mono text-sm"
            />
          </div>

          {/* Publish Status */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() =>
                setFormData({
                  ...formData,
                  is_published: !formData.is_published,
                })
              }
              className={`w-12 h-6 rounded-full transition-colors relative ${
                formData.is_published ? "bg-emerald-500" : "bg-gray-700"
              }`}
            >
              <span
                className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${
                  formData.is_published ? "left-7" : "left-1"
                }`}
              />
            </button>
            <span className="text-sm text-gray-400">
              {formData.is_published ? "Published" : "Draft"}
            </span>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex gap-3">
          <Link
            href="/admin/posts"
            className="flex-1 px-4 py-3 border border-gray-700 rounded-xl text-gray-400 hover:bg-white/5 text-center transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 px-4 py-3 bg-gradient-to-r from-emerald-500 to-teal-400 rounded-xl text-black font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {saving ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Save className="w-5 h-5" />
            )}
            Update Post
          </button>
        </div>
      </form>
    </div>
  );
}
