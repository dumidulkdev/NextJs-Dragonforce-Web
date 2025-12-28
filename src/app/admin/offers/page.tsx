"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  Tag,
  Calendar,
  Eye,
  EyeOff,
  Sparkles,
  Gift,
  Megaphone,
  Newspaper,
  Bell,
} from "lucide-react";
import toast from "react-hot-toast";

interface Offer {
  id: string;
  title: string;
  description: string | null;
  offer_type: string;
  discount_percentage: number | null;
  promo_code: string | null;
  image_url: string | null;
  background_color: string;
  valid_from: string;
  valid_till: string | null;
  is_active: boolean;
  priority: number;
  click_url: string | null;
  created_at: string;
}

export default function AdminOffersPage() {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOffers();
  }, []);

  const fetchOffers = async () => {
    try {
      const response = await fetch("/api/admin/offers");
      const data = await response.json();
      setOffers(data.offers || []);
    } catch {
      toast.error("Failed to fetch offers");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this offer?")) return;

    try {
      const response = await fetch(`/api/admin/offers/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) throw new Error("Failed to delete offer");

      toast.success("Offer deleted successfully");
      setOffers(offers.filter((o) => o.id !== id));
    } catch {
      toast.error("Failed to delete offer");
    }
  };

  const toggleActive = async (offer: Offer) => {
    try {
      const response = await fetch(`/api/admin/offers/${offer.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...offer, is_active: !offer.is_active }),
      });

      if (!response.ok) throw new Error("Failed to update offer");

      setOffers(
        offers.map((o) =>
          o.id === offer.id ? { ...o, is_active: !o.is_active } : o
        )
      );
      toast.success(offer.is_active ? "Offer deactivated" : "Offer activated");
    } catch {
      toast.error("Failed to update offer");
    }
  };

  const getOfferTypeIcon = (type: string) => {
    switch (type) {
      case "discount":
        return <Tag className="w-4 h-4" />;
      case "news":
        return <Newspaper className="w-4 h-4" />;
      case "announcement":
        return <Bell className="w-4 h-4" />;
      default:
        return <Gift className="w-4 h-4" />;
    }
  };

  const getOfferTypeColor = (type: string) => {
    switch (type) {
      case "discount":
        return "bg-red-500/20 text-red-400";
      case "news":
        return "bg-blue-500/20 text-blue-400";
      case "announcement":
        return "bg-purple-500/20 text-purple-400";
      default:
        return "bg-emerald-500/20 text-emerald-400";
    }
  };

  const isExpired = (validTill: string | null) => {
    if (!validTill) return false;
    return new Date(validTill) < new Date();
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Offers & Announcements</h1>
          <p className="text-gray-400 text-sm">
            Manage promotional offers and news for users
          </p>
        </div>
        <Link
          href="/admin/offers/new"
          className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-400 rounded-xl text-black font-semibold hover:opacity-90 transition-opacity"
        >
          <Plus className="w-4 h-4" />
          New Offer
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 bg-white/5 border border-gray-800 rounded-xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
              <Gift className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <p className="text-2xl font-bold">{offers.length}</p>
              <p className="text-gray-400 text-sm">Total</p>
            </div>
          </div>
        </div>
        <div className="p-4 bg-white/5 border border-gray-800 rounded-xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
              <Eye className="w-5 h-5 text-green-400" />
            </div>
            <div>
              <p className="text-2xl font-bold">
                {offers.filter((o) => o.is_active && !isExpired(o.valid_till)).length}
              </p>
              <p className="text-gray-400 text-sm">Active</p>
            </div>
          </div>
        </div>
        <div className="p-4 bg-white/5 border border-gray-800 rounded-xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-red-500/20 flex items-center justify-center">
              <Tag className="w-5 h-5 text-red-400" />
            </div>
            <div>
              <p className="text-2xl font-bold">
                {offers.filter((o) => o.offer_type === "discount").length}
              </p>
              <p className="text-gray-400 text-sm">Discounts</p>
            </div>
          </div>
        </div>
        <div className="p-4 bg-white/5 border border-gray-800 rounded-xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-yellow-500/20 flex items-center justify-center">
              <Calendar className="w-5 h-5 text-yellow-400" />
            </div>
            <div>
              <p className="text-2xl font-bold">
                {offers.filter((o) => isExpired(o.valid_till)).length}
              </p>
              <p className="text-gray-400 text-sm">Expired</p>
            </div>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {offers.length === 0 && (
        <div className="text-center py-12 bg-white/5 border border-gray-800 rounded-2xl">
          <Megaphone className="w-12 h-12 mx-auto text-gray-500 mb-4" />
          <h3 className="text-lg font-semibold mb-2">No Offers Yet</h3>
          <p className="text-gray-400 mb-4">
            Create your first promotional offer or announcement.
          </p>
          <Link
            href="/admin/offers/new"
            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-500 rounded-xl text-black font-semibold"
          >
            <Plus className="w-4 h-4" />
            Create Offer
          </Link>
        </div>
      )}

      {/* Offers Grid */}
      {offers.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {offers.map((offer) => {
            const expired = isExpired(offer.valid_till);

            return (
              <div
                key={offer.id}
                className={`bg-white/5 border rounded-xl overflow-hidden ${
                  expired
                    ? "border-red-500/30 opacity-60"
                    : offer.is_active
                    ? "border-gray-800"
                    : "border-yellow-500/30"
                }`}
              >
                {/* Image Preview */}
                <div
                  className="h-32 relative overflow-hidden"
                  style={{
                    background: offer.image_url
                      ? `url(${offer.image_url}) center/cover`
                      : `linear-gradient(135deg, ${offer.background_color}40, ${offer.background_color}20)`,
                  }}
                >
                  {/* Overlay with text */}
                  <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center p-4 text-center">
                    <h4 className="text-lg font-bold text-white drop-shadow-lg">
                      {offer.title}
                    </h4>
                    {offer.discount_percentage && (
                      <span className="mt-1 text-2xl font-bold text-emerald-400 drop-shadow-lg">
                        {offer.discount_percentage}% OFF
                      </span>
                    )}
                  </div>

                  {/* Status badges */}
                  <div className="absolute top-2 left-2 flex gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-medium ${getOfferTypeColor(
                        offer.offer_type
                      )}`}
                    >
                      {getOfferTypeIcon(offer.offer_type)}
                    </span>
                  </div>
                  <div className="absolute top-2 right-2 flex gap-2">
                    {expired && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-red-500/80 text-white">
                        Expired
                      </span>
                    )}
                    {!offer.is_active && !expired && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-500/80 text-black">
                        Inactive
                      </span>
                    )}
                  </div>
                </div>

                {/* Content */}
                <div className="p-4 space-y-3">
                  {offer.description && (
                    <p className="text-gray-400 text-sm line-clamp-2">
                      {offer.description}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2 text-xs">
                    {offer.promo_code && (
                      <span className="px-2 py-1 bg-emerald-500/20 text-emerald-400 rounded">
                        Code: {offer.promo_code}
                      </span>
                    )}
                    {offer.valid_till && (
                      <span className="px-2 py-1 bg-white/10 text-gray-400 rounded flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        Until {formatDate(offer.valid_till)}
                      </span>
                    )}
                    <span className="px-2 py-1 bg-white/10 text-gray-400 rounded">
                      Priority: {offer.priority}
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 pt-2">
                    <button
                      onClick={() => toggleActive(offer)}
                      className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg transition-colors ${
                        offer.is_active
                          ? "bg-yellow-500/20 hover:bg-yellow-500/30 text-yellow-400"
                          : "bg-green-500/20 hover:bg-green-500/30 text-green-400"
                      }`}
                    >
                      {offer.is_active ? (
                        <>
                          <EyeOff className="w-4 h-4" />
                          Hide
                        </>
                      ) : (
                        <>
                          <Eye className="w-4 h-4" />
                          Show
                        </>
                      )}
                    </button>
                    <Link
                      href={`/admin/offers/${offer.id}`}
                      className="flex items-center justify-center gap-2 px-3 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
                    >
                      <Pencil className="w-4 h-4" />
                      Edit
                    </Link>
                    <button
                      onClick={() => handleDelete(offer.id)}
                      className="flex items-center justify-center px-3 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
