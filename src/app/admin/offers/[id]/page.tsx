"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Loader2,
  Sparkles,
  Gift,
  Tag,
  Newspaper,
  Bell,
  Calendar,
  Link as LinkIcon,
  Percent,
  Hash,
  Palette,
  ImageIcon,
  Trash2,
} from "lucide-react";
import toast from "react-hot-toast";

interface FormData {
  title: string;
  description: string;
  offer_type: string;
  benefit_type: string;
  discount_percentage: string;
  promo_code: string;
  server_tier_restriction: string;
  image_url: string;
  background_color: string;
  valid_from: string;
  valid_till: string;
  is_active: boolean;
  priority: string;
  click_url: string;
  duration_override_days?: string;
}

export default function EditOfferPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [generatingImage, setGeneratingImage] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);

  const [formData, setFormData] = useState<FormData>({
    title: "",
    description: "",
    offer_type: "promotion",
    benefit_type: "promotion",
    discount_percentage: "",
    promo_code: "",
    server_tier_restriction: "all",
    image_url: "",
    background_color: "#10b981",
    valid_from: new Date().toISOString().split("T")[0],
    valid_till: "",
    is_active: true,
    priority: "0",
    click_url: "",
    duration_override_days: "",
  });

  useEffect(() => {
    fetchOffer();
  }, [id]);

  const fetchOffer = async () => {
    try {
      const response = await fetch(`/api/admin/offers/${id}`);
      if (!response.ok) throw new Error("Offer not found");

      const data = await response.json();
      const offer = data.offer;

      setFormData({
        title: offer.title || "",
        description: offer.description || "",
        offer_type: offer.offer_type || "promotion",
        benefit_type: offer.benefit_type || offer.offer_type || "promotion",
        discount_percentage: offer.discount_percentage?.toString() || "",
        promo_code: offer.promo_code || "",
        server_tier_restriction: offer.server_tier_restriction || "all",
        image_url: offer.image_url || "",
        background_color: offer.background_color || "#10b981",
        valid_from: offer.valid_from ? offer.valid_from.split("T")[0] : "",
        valid_till: offer.valid_till ? offer.valid_till.split("T")[0] : "",
        is_active: offer.is_active ?? true,
        priority: offer.priority?.toString() || "0",
        click_url: offer.click_url || "",
        duration_override_days: offer.duration_override_days?.toString() || "",
      });
    } catch {
      toast.error("Failed to load offer");
      router.push("/admin/offers");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;

    if (name === "benefit_type") {
      const nextBenefit = value;
      setFormData((prev) => ({
        ...prev,
        benefit_type: nextBenefit,
        server_tier_restriction:
          nextBenefit === "two_year_validity" ? "highend" : prev.server_tier_restriction,
        discount_percentage: nextBenefit === "two_year_validity" ? "" : prev.discount_percentage,
        duration_override_days: nextBenefit === "two_year_validity" ? "365" : prev.duration_override_days,
      }));
      return;
    }

    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const generateImage = async () => {
    if (!formData.title) {
      toast.error("Please enter a title first");
      return;
    }

    setGeneratingImage(true);
    setImageLoading(true);

    try {
      const response = await fetch("/api/admin/offers/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: formData.title,
          description: formData.description,
          offer_type: formData.offer_type,
        }),
      });

      const data = await response.json();

      if (data.success && data.imageUrl) {
        setFormData((prev) => ({ ...prev, image_url: data.imageUrl }));
        toast.success("Image generated! Loading preview...");
      } else {
        toast.error(data.error || "Failed to generate image");
      }
    } catch {
      toast.error("Failed to generate image");
    } finally {
      setGeneratingImage(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title) {
      toast.error("Title is required");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(`/api/admin/offers/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          duration_override_days: formData.duration_override_days
            ? parseInt(formData.duration_override_days)
            : null,
          discount_percentage: formData.discount_percentage
            ? parseInt(formData.discount_percentage)
            : null,
          priority: parseInt(formData.priority) || 0,
          valid_till: formData.valid_till || null,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to update offer");
      }

      toast.success("Offer updated successfully");
      router.push("/admin/offers");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update offer");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this offer?")) return;

    setDeleting(true);

    try {
      const response = await fetch(`/api/admin/offers/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) throw new Error("Failed to delete offer");

      toast.success("Offer deleted successfully");
      router.push("/admin/offers");
    } catch {
      toast.error("Failed to delete offer");
      setDeleting(false);
    }
  };

  const offerTypes = [
    { value: "promotion", label: "Promotion", icon: Gift, color: "text-emerald-400" },
    { value: "discount", label: "Discount", icon: Tag, color: "text-red-400" },
    { value: "news", label: "News", icon: Newspaper, color: "text-blue-400" },
    { value: "announcement", label: "Announcement", icon: Bell, color: "text-purple-400" },
  ];

  const benefitTypes = [
    { value: "promotion", label: "Standard Promo" },
    { value: "discount", label: "Discount" },
    { value: "two_year_validity", label: "2-Year Validity (High-End only)" },
  ];

  const colorPresets = [
    "#10b981",
    "#3b82f6",
    "#8b5cf6",
    "#ef4444",
    "#f59e0b",
    "#ec4899",
    "#06b6d4",
    "#84cc16",
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Link
            href="/admin/offers"
            className="p-2 bg-white/5 hover:bg-white/10 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold">Edit Offer</h1>
            <p className="text-gray-400 text-sm">Update offer details</p>
          </div>
        </div>
        <button
          onClick={handleDelete}
          disabled={deleting}
          className="flex items-center gap-2 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-xl transition-colors disabled:opacity-50"
        >
          {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
          Delete
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <div className="p-6 bg-white/5 border border-gray-800 rounded-2xl space-y-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Gift className="w-5 h-5 text-emerald-400" />
            Offer Details
          </h2>

          <div>
            <label className="block text-sm text-gray-400 mb-1">
              Title <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g., 50% OFF Premium Package!"
              className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-emerald-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1">Description</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Describe your offer in detail..."
              rows={3}
              className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-emerald-500 resize-none"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Offer Type</label>
              <select
                name="offer_type"
                value={formData.offer_type}
                onChange={handleChange}
                className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-emerald-500"
              >
                {offerTypes.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">Benefit Type</label>
              <select
                name="benefit_type"
                value={formData.benefit_type}
                onChange={handleChange}
                className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-emerald-500"
              >
                {benefitTypes.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
              {formData.benefit_type === "two_year_validity" && (
                <p className="text-xs text-amber-400 mt-1">
                  Applies only to High-End servers and grants 2 years validity at 1-year price.
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">Priority</label>
              <input
                type="number"
                name="priority"
                value={formData.priority}
                onChange={handleChange}
                placeholder="0"
                min="0"
                className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">
                <Percent className="w-3 h-3 inline mr-1" />
                Discount Percentage
              </label>
              <input
                type="number"
                name="discount_percentage"
                value={formData.discount_percentage}
                onChange={handleChange}
                placeholder="e.g., 50"
                min="0"
                max="100"
                disabled={formData.benefit_type === "two_year_validity"}
                className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-emerald-500 disabled:opacity-50"
              />
              {formData.benefit_type === "two_year_validity" && (
                <p className="text-xs text-gray-500 mt-1">Price stays the same; validity extends to 2 years.</p>
              )}
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">
                <Hash className="w-3 h-3 inline mr-1" />
                Promo Code
              </label>
              <input
                type="text"
                name="promo_code"
                value={formData.promo_code}
                onChange={handleChange}
                placeholder="e.g., SAVE50"
                className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-emerald-500 uppercase"
              />
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">
                Server Tier Restriction
              </label>
              <select
                name="server_tier_restriction"
                value={formData.server_tier_restriction}
                onChange={handleChange}
                disabled={formData.benefit_type === "two_year_validity"}
                className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-emerald-500 disabled:opacity-50"
              >
                <option value="all">All Servers</option>
                <option value="lowend">Low-End Only</option>
                <option value="highend">High-End Only</option>
                <option value="torrent">Torrent Only</option>
              </select>
              <p className="text-xs text-gray-500 mt-1">
                Limit promo code to specific server tiers
              </p>
              {formData.benefit_type === "two_year_validity" && (
                <p className="text-xs text-amber-400 mt-1">Locked to High-End for this benefit.</p>
              )}
            </div>
          </div>
        </div>

        {/* Image Section */}
        <div className="p-6 bg-white/5 border border-gray-800 rounded-2xl space-y-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-blue-400" />
            Banner Image
          </h2>

          {/* Image Preview */}
          <div
            className="relative h-48 rounded-xl overflow-hidden"
            style={{
              background: formData.image_url
                ? `url(${formData.image_url}) center/cover`
                : `linear-gradient(135deg, ${formData.background_color}40, ${formData.background_color}20)`,
            }}
          >
            {imageLoading && formData.image_url && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                <Loader2 className="w-8 h-8 animate-spin text-white" />
              </div>
            )}
            {formData.image_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={formData.image_url}
                alt="Preview"
                className="absolute inset-0 w-full h-full object-cover"
                onLoad={() => setImageLoading(false)}
                onError={() => {
                  setImageLoading(false);
                }}
              />
            )}
            <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center p-4 text-center">
              <h4 className="text-xl font-bold text-white drop-shadow-lg">
                {formData.title || "Your Title Here"}
              </h4>
              {formData.discount_percentage && (
                <span className="mt-2 text-3xl font-bold text-emerald-400 drop-shadow-lg">
                  {formData.discount_percentage}% OFF
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={generateImage}
            disabled={generatingImage || !formData.title}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {generatingImage ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Sparkles className="w-5 h-5" />
            )}
            {generatingImage ? "Generating..." : "Regenerate AI Background"}
          </button>

          <div>
            <label className="block text-sm text-gray-400 mb-1">Custom Image URL</label>
            <input
              type="url"
              name="image_url"
              value={formData.image_url}
              onChange={handleChange}
              placeholder="https://example.com/image.jpg"
              className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-2">
              <Palette className="w-3 h-3 inline mr-1" />
              Fallback Background Color
            </label>
            <div className="flex flex-wrap gap-2">
              {colorPresets.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, background_color: color }))}
                  className={`w-8 h-8 rounded-lg transition-transform hover:scale-110 ${
                    formData.background_color === color ? "ring-2 ring-white ring-offset-2 ring-offset-[#0a0f0d]" : ""
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
              <input
                type="color"
                name="background_color"
                value={formData.background_color}
                onChange={handleChange}
                className="w-8 h-8 rounded-lg cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Validity */}
        <div className="p-6 bg-white/5 border border-gray-800 rounded-2xl space-y-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Calendar className="w-5 h-5 text-yellow-400" />
            Validity
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Valid From</label>
              <input
                type="date"
                name="valid_from"
                value={formData.valid_from}
                onChange={handleChange}
                className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">Valid Till</label>
              <input
                type="date"
                name="valid_till"
                value={formData.valid_till}
                onChange={handleChange}
                className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1">
              <LinkIcon className="w-3 h-3 inline mr-1" />
              Click URL (Optional)
            </label>
            <input
              type="url"
              name="click_url"
              value={formData.click_url}
              onChange={handleChange}
              placeholder="https://example.com/promo"
              className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-emerald-500"
            />
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              name="is_active"
              checked={formData.is_active}
              onChange={handleChange}
              className="w-4 h-4 rounded border-gray-600 text-emerald-500 focus:ring-emerald-500"
            />
            <span className="text-sm">Active (visible to users)</span>
          </label>
        </div>

        {/* Submit */}
        <div className="flex gap-3">
          <Link
            href="/admin/offers"
            className="flex-1 py-3 text-center bg-white/10 hover:bg-white/20 rounded-xl transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-emerald-500 to-teal-400 rounded-xl text-black font-semibold hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            Save Changes
          </button>
        </div>
      </form>
    </div>
  );
}
