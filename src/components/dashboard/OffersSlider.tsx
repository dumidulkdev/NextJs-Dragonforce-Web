"use client";

import { useState, useEffect, useCallback } from "react";
import { ChevronLeft, ChevronRight, Tag, Gift, Newspaper, Bell, Clock } from "lucide-react";

interface Offer {
  id: string;
  title: string;
  description: string | null;
  offer_type: string;
  discount_percentage: number | null;
  promo_code: string | null;
  image_url: string | null;
  background_color: string;
  valid_till: string | null;
  click_url: string | null;
}

export default function OffersSlider() {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    fetchOffers();
  }, []);

  const fetchOffers = async () => {
    try {
      const response = await fetch("/api/offers");
      const data = await response.json();
      setOffers(data.offers || []);
    } catch (error) {
      console.error("Failed to fetch offers:", error);
    } finally {
      setLoading(false);
    }
  };

  const nextSlide = useCallback(() => {
    if (offers.length <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % offers.length);
  }, [offers.length]);

  const prevSlide = () => {
    if (offers.length <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + offers.length) % offers.length);
  };

  // Auto-slide every 5 seconds
  useEffect(() => {
    if (offers.length <= 1 || isPaused) return;

    const interval = setInterval(nextSlide, 5000);
    return () => clearInterval(interval);
  }, [offers.length, isPaused, nextSlide]);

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

  const getOfferTypeBadge = (type: string) => {
    const colors: Record<string, string> = {
      discount: "bg-red-500/80",
      news: "bg-blue-500/80",
      announcement: "bg-purple-500/80",
      promotion: "bg-emerald-500/80",
    };
    return colors[type] || colors.promotion;
  };

  const formatTimeLeft = (validTill: string | null) => {
    if (!validTill) return null;
    const end = new Date(validTill);
    const now = new Date();
    const diff = end.getTime() - now.getTime();

    if (diff <= 0) return null;

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

    if (days > 0) return `${days}d ${hours}h left`;
    if (hours > 0) return `${hours}h left`;
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return `${minutes}m left`;
  };

  const handleClick = (offer: Offer) => {
    if (offer.click_url) {
      window.open(offer.click_url, "_blank");
    }
  };

  if (loading) {
    return (
      <div className="w-full h-40 sm:h-48 bg-white/5 rounded-2xl animate-pulse" />
    );
  }

  if (offers.length === 0) {
    return null; // Don't show anything if no offers
  }

  const currentOffer = offers[currentIndex];

  return (
    <div
      className="relative w-full rounded-2xl overflow-hidden"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Main Slide */}
      <div
        className={`relative h-40 sm:h-48 md:h-56 ${currentOffer.click_url ? "cursor-pointer" : ""}`}
        onClick={() => handleClick(currentOffer)}
      >
        {/* Background Image or Gradient */}
        <div
          className="absolute inset-0 transition-all duration-500"
          style={{
            background: currentOffer.image_url
              ? "transparent"
              : `linear-gradient(135deg, ${currentOffer.background_color}60, ${currentOffer.background_color}30)`,
          }}
        >
          {currentOffer.image_url && (
            <img
              src={currentOffer.image_url}
              alt={currentOffer.title}
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}
        </div>

        {/* Overlay */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/50 to-transparent" />

        {/* Content */}
        <div className="relative h-full flex flex-col justify-center p-4 sm:p-6 md:p-8">
          {/* Type Badge */}
          <div className="flex items-center gap-2 mb-2">
            <span
              className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium text-white ${getOfferTypeBadge(
                currentOffer.offer_type
              )}`}
            >
              {getOfferTypeIcon(currentOffer.offer_type)}
              {currentOffer.offer_type.charAt(0).toUpperCase() + currentOffer.offer_type.slice(1)}
            </span>
            {currentOffer.valid_till && formatTimeLeft(currentOffer.valid_till) && (
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-500/80 text-black">
                <Clock className="w-3 h-3" />
                {formatTimeLeft(currentOffer.valid_till)}
              </span>
            )}
          </div>

          {/* Title */}
          <h3 className="text-xl sm:text-2xl md:text-3xl font-bold text-white drop-shadow-lg mb-1 sm:mb-2">
            {currentOffer.title}
          </h3>

          {/* Discount Badge */}
          {currentOffer.discount_percentage && (
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl sm:text-3xl md:text-4xl font-bold text-emerald-400 drop-shadow-lg">
                {currentOffer.discount_percentage}% OFF
              </span>
            </div>
          )}

          {/* Description */}
          {currentOffer.description && (
            <p className="text-gray-200 text-xs sm:text-sm md:text-base max-w-md line-clamp-2 drop-shadow">
              {currentOffer.description}
            </p>
          )}

          {/* Promo Code */}
          {currentOffer.promo_code && (
            <div className="mt-2 sm:mt-3">
              <span className="inline-flex items-center gap-2 px-3 py-1.5 bg-white/20 backdrop-blur-sm rounded-lg text-sm font-mono">
                Use code:{" "}
                <span className="font-bold text-emerald-400">
                  {currentOffer.promo_code}
                </span>
              </span>
            </div>
          )}
        </div>

        {/* Navigation Arrows */}
        {offers.length > 1 && (
          <>
            <button
              onClick={(e) => {
                e.stopPropagation();
                prevSlide();
              }}
              className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 sm:p-2 bg-black/50 hover:bg-black/70 rounded-full transition-colors"
              aria-label="Previous offer"
            >
              <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                nextSlide();
              }}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 sm:p-2 bg-black/50 hover:bg-black/70 rounded-full transition-colors"
              aria-label="Next offer"
            >
              <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
            </button>
          </>
        )}
      </div>

      {/* Dots Indicator */}
      {offers.length > 1 && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
          {offers.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentIndex(index)}
              className={`w-2 h-2 rounded-full transition-all ${
                index === currentIndex
                  ? "bg-emerald-400 w-6"
                  : "bg-white/50 hover:bg-white/70"
              }`}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
