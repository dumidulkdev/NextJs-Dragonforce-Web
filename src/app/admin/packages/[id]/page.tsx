"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Save, Plus, X, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

// Sri Lankan ISPs with logos
const SRI_LANKAN_ISPS = [
  { id: "dialog", name: "Dialog", logo: "/isps/dialog.png", color: "#ED1C24" },
  { id: "mobitel", name: "Mobitel", logo: "/isps/mobitel.png", color: "#00A651" },
  { id: "slt", name: "SLT", logo: "/isps/slt.png", color: "#003087" },
  { id: "hutch", name: "Hutch", logo: "/isps/hutch.png", color: "#FF6600" },
  { id: "airtel", name: "Airtel", logo: "/isps/airtel.png", color: "#E40000" },
];

interface EditPackagePageProps {
  params: Promise<{ id: string }>;
}

export default function EditPackagePage({ params }: EditPackagePageProps) {
  const { id } = use(params);
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    duration_days: "",
    data_limit_gb: "",
    server_access: "",
    isp: "",
    is_active: true,
  });
  const [features, setFeatures] = useState<string[]>([]);
  const [newFeature, setNewFeature] = useState("");

  const selectedIsp = SRI_LANKAN_ISPS.find((isp) => isp.id === formData.isp);

  useEffect(() => {
    const fetchPackage = async () => {
      try {
        const response = await fetch(`/api/admin/packages/${id}`);
        if (!response.ok) throw new Error("Failed to fetch");
        const data = await response.json();
        const pkg = data.package;

        setFormData({
          name: pkg.name || "",
          description: pkg.description || "",
          price: pkg.price?.toString() || "",
          duration_days: pkg.duration_days?.toString() || "",
          data_limit_gb: pkg.data_limit_gb?.toString() || "",
          server_access: pkg.server_access?.toString() || "",
          isp: pkg.isp || "",
          is_active: pkg.is_active ?? true,
        });
        setFeatures(pkg.features || []);
      } catch {
        toast.error("Failed to load package");
        router.push("/admin/packages");
      } finally {
        setLoading(false);
      }
    };

    fetchPackage();
  }, [id, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name || !formData.price || !formData.duration_days) {
      toast.error("Please fill in all required fields");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(`/api/admin/packages/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          features,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to update package");
      }

      toast.success("Package updated successfully");
      router.push("/admin/packages");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update package");
    } finally {
      setSaving(false);
    }
  };

  const addFeature = () => {
    if (newFeature.trim() && !features.includes(newFeature.trim())) {
      setFeatures([...features, newFeature.trim()]);
      setNewFeature("");
    }
  };

  const removeFeature = (index: number) => {
    setFeatures(features.filter((_, i) => i !== index));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          href="/admin/packages"
          className="p-2 rounded-xl hover:bg-white/10 text-gray-400 hover:text-white transition-all"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold">Edit Package</h1>
          <p className="text-gray-400 text-sm">Update package details</p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="p-6 bg-white/5 border border-gray-800 rounded-2xl space-y-5">
          {/* Name */}
          <div>
            <label className="block text-sm text-gray-400 mb-2">
              Package Name <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., Premium Plan"
              className="w-full px-4 py-3 bg-transparent border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50 transition-colors"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm text-gray-400 mb-2">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Brief description of the package..."
              rows={3}
              className="w-full px-4 py-3 bg-transparent border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50 transition-colors resize-none"
            />
          </div>

          {/* Price & Duration */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-2">
                Price (LKR) <span className="text-red-400">*</span>
              </label>
              <input
                type="number"
                step="1"
                min="0"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                placeholder="1500"
                className="w-full px-4 py-3 bg-transparent border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50 transition-colors"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-2">
                Duration (Days) <span className="text-red-400">*</span>
              </label>
              <input
                type="number"
                min="1"
                value={formData.duration_days}
                onChange={(e) => setFormData({ ...formData, duration_days: e.target.value })}
                placeholder="30"
                className="w-full px-4 py-3 bg-transparent border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50 transition-colors"
              />
            </div>
          </div>

          {/* Data Limit & Server Access */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-2">
                Data Limit (GB) <span className="text-gray-600 text-xs">Leave empty for unlimited</span>
              </label>
              <input
                type="number"
                min="0"
                value={formData.data_limit_gb}
                onChange={(e) => setFormData({ ...formData, data_limit_gb: e.target.value })}
                placeholder="Unlimited"
                className="w-full px-4 py-3 bg-transparent border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50 transition-colors"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-2">
                Server Access <span className="text-gray-600 text-xs">Leave empty for all</span>
              </label>
              <input
                type="number"
                min="0"
                value={formData.server_access}
                onChange={(e) => setFormData({ ...formData, server_access: e.target.value })}
                placeholder="All servers"
                className="w-full px-4 py-3 bg-transparent border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50 transition-colors"
              />
            </div>
          </div>

          {/* ISP Selection */}
          <div>
            <label className="block text-sm text-gray-400 mb-2">
              ISP Provider <span className="text-gray-600 text-xs">(Optional)</span>
            </label>
            <div className="flex items-center gap-4">
              <select
                value={formData.isp}
                onChange={(e) => setFormData({ ...formData, isp: e.target.value })}
                className="flex-1 px-4 py-3 bg-transparent border border-gray-700 rounded-xl text-white focus:outline-none focus:border-emerald-500/50 transition-colors"
              >
                <option value="" className="bg-gray-900">Select ISP (Optional)</option>
                {SRI_LANKAN_ISPS.map((isp) => (
                  <option key={isp.id} value={isp.id} className="bg-gray-900">
                    {isp.name}
                  </option>
                ))}
              </select>
              {selectedIsp && (
                <div
                  className="w-14 h-14 rounded-xl border-2 flex items-center justify-center bg-white/10 p-2"
                  style={{ borderColor: selectedIsp.color }}
                >
                  <Image
                    src={selectedIsp.logo}
                    alt={selectedIsp.name}
                    width={40}
                    height={40}
                    className="object-contain"
                  />
                </div>
              )}
            </div>
            {/* ISP Quick Select Grid */}
            <div className="grid grid-cols-5 gap-2 mt-3">
              {SRI_LANKAN_ISPS.map((isp) => (
                <button
                  key={isp.id}
                  type="button"
                  onClick={() => setFormData({ ...formData, isp: isp.id })}
                  className={`p-2 rounded-xl border-2 transition-all flex items-center justify-center bg-white/5 hover:bg-white/10 ${
                    formData.isp === isp.id
                      ? "border-emerald-500 ring-2 ring-emerald-500/30"
                      : "border-gray-700"
                  }`}
                  title={isp.name}
                >
                  <Image
                    src={isp.logo}
                    alt={isp.name}
                    width={32}
                    height={32}
                    className="object-contain"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Features */}
          <div>
            <label className="block text-sm text-gray-400 mb-2">Features</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={newFeature}
                onChange={(e) => setNewFeature(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && (e.preventDefault(), addFeature())}
                placeholder="Add a feature..."
                className="flex-1 px-4 py-3 bg-transparent border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50 transition-colors"
              />
              <button
                type="button"
                onClick={addFeature}
                className="px-4 py-3 bg-white/10 border border-gray-700 rounded-xl hover:bg-white/20 transition-colors"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
            {features.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {features.map((feature, index) => (
                  <span
                    key={index}
                    className="flex items-center gap-1 px-3 py-1 bg-emerald-500/20 text-emerald-400 rounded-full text-sm"
                  >
                    {feature}
                    <button
                      type="button"
                      onClick={() => removeFeature(index)}
                      className="hover:text-white"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Active Status */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setFormData({ ...formData, is_active: !formData.is_active })}
              className={`w-12 h-6 rounded-full transition-colors relative ${
                formData.is_active ? "bg-emerald-500" : "bg-gray-700"
              }`}
            >
              <span
                className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${
                  formData.is_active ? "left-7" : "left-1"
                }`}
              />
            </button>
            <span className="text-sm text-gray-400">Package is active</span>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex gap-3">
          <Link
            href="/admin/packages"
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
            Save Changes
          </button>
        </div>
      </form>
    </div>
  );
}
