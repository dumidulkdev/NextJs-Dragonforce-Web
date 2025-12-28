"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Check, Zap, Crown, Rocket, Loader2, Package, ShoppingCart } from "lucide-react";
import type { Package as PackageType } from "@/lib/supabase";

// Sri Lankan ISPs with logos
const ISP_CONFIG: Record<string, { name: string; logo: string; color: string }> = {
  dialog: { name: "Dialog", logo: "/isps/dialog.png", color: "#ED1C24" },
  mobitel: { name: "Mobitel", logo: "/isps/mobitel.png", color: "#00A651" },
  slt: { name: "SLT", logo: "/isps/slt.png", color: "#003087" },
  hutch: { name: "Hutch", logo: "/isps/hutch.png", color: "#FF6600" },
  airtel: { name: "Airtel", logo: "/isps/airtel.png", color: "#E40000" },
};

const iconMap: Record<number, typeof Zap> = {
  0: Zap,
  1: Crown,
  2: Rocket,
};

const colorMap: Record<number, string> = {
  0: "from-teal-500 to-cyan-500",
  1: "from-emerald-500 to-teal-400",
  2: "from-green-500 to-emerald-500",
};

export default function PackagesPage() {
  const router = useRouter();
  const [packages, setPackages] = useState<PackageType[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPackages();
  }, []);

  const fetchPackages = async () => {
    try {
      const response = await fetch("/api/packages");
      const data = await response.json();
      setPackages(data.packages || []);
    } catch (error) {
      console.error("Failed to fetch packages:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatDuration = (days: number) => {
    if (days === 30) return "1 Month";
    if (days === 90) return "3 Months";
    if (days === 180) return "6 Months";
    if (days === 365) return "1 Year";
    return `${days} Days`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
      </div>
    );
  }

  if (packages.length === 0) {
    return (
      <div className="space-y-4 sm:space-y-6 md:space-y-8">
        <div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold mb-2">
            Packages
          </h1>
          <p className="text-gray-400 text-sm sm:text-base">
            Choose the perfect plan for your needs
          </p>
        </div>
        <div className="text-center py-12">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-emerald-500/20 flex items-center justify-center">
            <Package className="w-8 h-8 text-emerald-400" />
          </div>
          <h3 className="text-xl font-semibold mb-2">No Packages Available</h3>
          <p className="text-gray-400">
            Check back later for available VPN packages!
          </p>
        </div>
      </div>
    );
  }

  // No longer using popular index

  return (
    <div className="space-y-4 sm:space-y-6 md:space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl md:text-3xl font-bold mb-2">
          Packages
        </h1>
        <p className="text-gray-400 text-sm sm:text-base">
          Choose the perfect plan for your needs
        </p>
      </div>

      {/* Packages Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {packages.map((pkg, index) => {
          const Icon = iconMap[index % 3] || Zap;
          const color = colorMap[index % 3] || colorMap[0];
          const ispConfig = pkg.isp ? ISP_CONFIG[pkg.isp] : null;

          return (
            <div
              key={pkg.id}
              className="relative glass rounded-2xl sm:rounded-3xl p-4 sm:p-6 card-3d"
            >
              {/* ISP Logo or Default Icon */}
              {ispConfig ? (
                <div
                  className="w-10 h-10 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl flex items-center justify-center mb-3 sm:mb-4 bg-white/10 p-2"
                  style={{ borderColor: ispConfig.color, borderWidth: 2 }}
                >
                  <Image
                    src={ispConfig.logo}
                    alt={ispConfig.name}
                    width={40}
                    height={40}
                    className="object-contain"
                  />
                </div>
              ) : (
                <div
                  className={`w-10 h-10 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl bg-gradient-to-r ${color} flex items-center justify-center mb-3 sm:mb-4`}
                >
                  <Icon className="w-5 h-5 sm:w-7 sm:h-7 text-white" />
                </div>
              )}

              <h3 className="text-xl sm:text-2xl font-bold mb-1">{pkg.name}</h3>
              <p className="text-gray-400 text-xs sm:text-sm mb-3 sm:mb-4">
                {formatDuration(pkg.duration_days)}
              </p>

              <div className="flex items-baseline gap-1 mb-4 sm:mb-6">
                <span className="text-2xl sm:text-4xl font-bold">
                  LKR {pkg.price.toLocaleString()}
                </span>
                <span className="text-gray-400 text-sm">
                  / {pkg.duration_days <= 30 ? "month" : "period"}
                </span>
              </div>

              <ul className="space-y-2 sm:space-y-3 mb-4 sm:mb-6">
                {pkg.data_limit_gb !== null && (
                  <li className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm">
                    <div
                      className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-gradient-to-r ${color} flex items-center justify-center flex-shrink-0`}
                    >
                      <Check className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-white" />
                    </div>
                    <span className="text-gray-300">
                      {pkg.data_limit_gb} GB Data
                    </span>
                  </li>
                )}
                {pkg.data_limit_gb === null && (
                  <li className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm">
                    <div
                      className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-gradient-to-r ${color} flex items-center justify-center flex-shrink-0`}
                    >
                      <Check className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-white" />
                    </div>
                    <span className="text-gray-300">Unlimited Data</span>
                  </li>
                )}
                {pkg.server_access !== null && (
                  <li className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm">
                    <div
                      className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-gradient-to-r ${color} flex items-center justify-center flex-shrink-0`}
                    >
                      <Check className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-white" />
                    </div>
                    <span className="text-gray-300">
                      {pkg.server_access} Servers
                    </span>
                  </li>
                )}
                {pkg.server_access === null && (
                  <li className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm">
                    <div
                      className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-gradient-to-r ${color} flex items-center justify-center flex-shrink-0`}
                    >
                      <Check className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-white" />
                    </div>
                    <span className="text-gray-300">All Servers</span>
                  </li>
                )}
                {pkg.features?.map((feature, featureIndex) => (
                  <li
                    key={featureIndex}
                    className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm"
                  >
                    <div
                      className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-gradient-to-r ${color} flex items-center justify-center flex-shrink-0`}
                    >
                      <Check className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-white" />
                    </div>
                    <span className="text-gray-300">{feature}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={() => router.push(`/dashboard/checkout?package=${pkg.id}`)}
                className="w-full py-3 sm:py-4 rounded-xl font-semibold transition-all duration-300 text-sm sm:text-base flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20"
              >
                <ShoppingCart className="w-4 h-4" />
                Get Package
              </button>
            </div>
          );
        })}
      </div>

    </div>
  );
}
