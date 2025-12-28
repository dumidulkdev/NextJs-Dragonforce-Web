"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  Loader2,
  FileText,
  Server,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  Calendar,
  Clock,
  Crown,
  Zap,
  Download,
  ShoppingBag,
  ArrowUp,
  ArrowDown,
  Activity,
  Wifi,
  WifiOff,
  TrendingUp,
  Timer,
  AlertTriangle,
  RefreshCw,
  QrCode,
  AlertCircle,
  Package,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { QRCodeSVG } from "qrcode.react";

// Sri Lankan ISPs with logos
const ISP_CONFIG: Record<string, { name: string; logo: string; color: string }> = {
  dialog: { name: "Dialog", logo: "/isps/dialog.png", color: "#ED1C24" },
  mobitel: { name: "Mobitel", logo: "/isps/mobitel.png", color: "#00A651" },
  slt: { name: "SLT", logo: "/isps/slt.png", color: "#003087" },
  hutch: { name: "Hutch", logo: "/isps/hutch.png", color: "#FF6600" },
  airtel: { name: "Airtel", logo: "/isps/airtel.png", color: "#E40000" },
};

interface Config {
  id: string;
  config_name: string;
  config_type: string;
  config_data: string;
  is_active: boolean;
  downloads: number;
  created_at: string;
  expires_at: string | null;
  order: {
    id: string;
    verification_token: string;
    quantity: number;
    package: {
      name: string;
      duration_days: number;
      isp?: string;
    };
  };
  server: {
    id: string;
    name: string;
    flag: string;
    location: string;
    server_tier: string;
  };
}

interface TrafficData {
  enable: boolean;
  email: string;
  upload: number;
  download: number;
  total: number;
  expiryTime: number;
  lastOnline: number;
}

export default function ConfigsPage() {
  const [configs, setConfigs] = useState<Config[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedConfigs, setExpandedConfigs] = useState<Set<string>>(new Set());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [trafficData, setTrafficData] = useState<Record<string, TrafficData | null>>({});
  const [loadingTraffic, setLoadingTraffic] = useState<Set<string>>(new Set());
  const [qrConfig, setQrConfig] = useState<Config | null>(null);

  useEffect(() => {
    fetchConfigs();
  }, []);

  // Auto-refresh traffic data for expanded configs every 30 seconds
  useEffect(() => {
    if (expandedConfigs.size === 0) return;

    const interval = setInterval(() => {
      expandedConfigs.forEach((configId) => {
        const config = configs.find((c) => c.id === configId);
        if (config) {
          fetchTrafficDataForce(config);
        }
      });
    }, 30000);

    return () => clearInterval(interval);
  }, [expandedConfigs, configs]);

  const fetchConfigs = async () => {
    try {
      const res = await fetch("/api/configs");
      const data = await res.json();
      if (data.configs) {
        setConfigs(data.configs);
      }
    } catch (error) {
      console.error("Failed to fetch configs:", error);
      toast.error("Failed to load configs");
    } finally {
      setLoading(false);
    }
  };

  // Force fetch traffic data (ignores cache)
  const fetchTrafficDataForce = async (config: Config) => {
    if (loadingTraffic.has(config.id)) return;

    setLoadingTraffic((prev) => new Set(prev).add(config.id));

    try {
      const params = new URLSearchParams({
        configId: config.id,
      });

      const res = await fetch(`/api/configs/traffic?${params.toString()}`);
      const data = await res.json();

      if (data.success && data.traffic) {
        setTrafficData((prev) => ({
          ...prev,
          [config.id]: data.traffic,
        }));
      } else {
        setTrafficData((prev) => ({
          ...prev,
          [config.id]: null,
        }));
      }
    } catch (error) {
      console.error("Failed to fetch traffic:", error);
    } finally {
      setLoadingTraffic((prev) => {
        const newSet = new Set(prev);
        newSet.delete(config.id);
        return newSet;
      });
    }
  };

  const fetchTrafficData = async (config: Config) => {
    // Skip if already loading or already fetched
    if (loadingTraffic.has(config.id) || trafficData[config.id] !== undefined) {
      return;
    }

    setLoadingTraffic((prev) => new Set(prev).add(config.id));

    try {
      const params = new URLSearchParams({
        configId: config.id,
      });

      const res = await fetch(`/api/configs/traffic?${params.toString()}`);
      const data = await res.json();

      if (data.success && data.traffic) {
        setTrafficData((prev) => ({
          ...prev,
          [config.id]: data.traffic,
        }));
      } else {
        setTrafficData((prev) => ({
          ...prev,
          [config.id]: null,
        }));
      }
    } catch (error) {
      console.error("Failed to fetch traffic:", error);
      setTrafficData((prev) => ({
        ...prev,
        [config.id]: null,
      }));
    } finally {
      setLoadingTraffic((prev) => {
        const newSet = new Set(prev);
        newSet.delete(config.id);
        return newSet;
      });
    }
  };

  const toggleExpand = (configId: string) => {
    setExpandedConfigs((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(configId)) {
        newSet.delete(configId);
      } else {
        newSet.add(configId);
        // Fetch traffic data when expanding
        const config = configs.find((c) => c.id === configId);
        if (config) {
          fetchTrafficData(config);
        }
      }
      return newSet;
    });
  };

  const copyConfig = async (config: Config) => {
    try {
      await navigator.clipboard.writeText(config.config_data);
      setCopiedId(config.id);
      toast.success("Config copied to clipboard!");
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      toast.error("Failed to copy config");
    }
  };

  const getConfigTypeIcon = (type: string) => {
    switch (type) {
      case "highend":
        return <Crown className="w-4 h-4 text-yellow-400" />;
      case "torrent":
        return <Zap className="w-4 h-4 text-purple-400" />;
      case "lowend":
        return <Server className="w-4 h-4 text-gray-400" />;
      default:
        return <FileText className="w-4 h-4 text-emerald-400" />;
    }
  };

  const getConfigTypeBadge = (type: string) => {
    switch (type) {
      case "highend":
        return "bg-yellow-500/20 text-yellow-400 border-yellow-500/30";
      case "torrent":
        return "bg-purple-500/20 text-purple-400 border-purple-500/30";
      case "lowend":
        return "bg-gray-500/20 text-gray-400 border-gray-500/30";
      default:
        return "bg-emerald-500/20 text-emerald-400 border-emerald-500/30";
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const isExpired = (expiresAt: string | null) => {
    if (!expiresAt) return false;
    return new Date(expiresAt) < new Date();
  };

  const getDaysRemaining = (expiresAt: string | null) => {
    if (!expiresAt) return null;
    const now = new Date();
    const expiry = new Date(expiresAt);
    const diff = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return diff;
  };

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const formatLastOnline = (timestamp: number): string => {
    if (timestamp === 0) return "Never";
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins} min ago`;

    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;

    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  const formatExpiryDate = (expiryTime: number): string => {
    if (expiryTime === 0) return "Unlimited";
    const date = new Date(expiryTime);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getExpiryStatus = (expiresAt: string | null): { text: string; color: string; urgent: boolean } => {
    if (!expiresAt) return { text: "No expiry", color: "text-gray-400", urgent: false };

    const now = new Date();
    const expiry = new Date(expiresAt);
    const daysLeft = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    if (daysLeft < 0) return { text: "Expired", color: "text-red-400", urgent: true };
    if (daysLeft === 0) return { text: "Expires today!", color: "text-red-400", urgent: true };
    if (daysLeft <= 3) return { text: `${daysLeft} day${daysLeft > 1 ? 's' : ''} left`, color: "text-orange-400", urgent: true };
    if (daysLeft <= 7) return { text: `${daysLeft} days left`, color: "text-yellow-400", urgent: false };
    if (daysLeft <= 30) return { text: `${daysLeft} days left`, color: "text-emerald-400", urgent: false };
    return { text: `${daysLeft} days left`, color: "text-green-400", urgent: false };
  };

  // Calculate percentage for progress bars
  const calculatePercentage = (value: number, total: number): number => {
    if (total === 0) return 0;
    return Math.min((value / total) * 100, 100);
  };

  // Refresh traffic data for a config
  const refreshTrafficData = async (config: Config) => {
    // Clear existing data to force refresh
    setTrafficData((prev) => {
      const newData = { ...prev };
      delete newData[config.id];
      return newData;
    });
    // Fetch fresh data
    await fetchTrafficData(config);
    toast.success("Traffic data refreshed!");
  };

  // Group configs by order
  const groupedConfigs = configs.reduce((acc, config) => {
    const orderId = config.order?.id || "unknown";
    if (!acc[orderId]) {
      acc[orderId] = {
        order: config.order,
        server: config.server,
        configs: [],
      };
    }
    acc[orderId].configs.push(config);
    return acc;
  }, {} as Record<string, { order: Config["order"]; server: Config["server"]; configs: Config[] }>);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Back Button */}
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Dashboard
      </Link>

      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">My Configs</h1>
        <p className="text-gray-400 mt-1">View and copy your V2Ray configurations</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        <div className="glass rounded-xl p-2 sm:p-4 min-h-[70px] sm:min-h-0">
          <p className="text-gray-400 text-[10px] sm:text-sm whitespace-nowrap">Total Configs</p>
          <p className="text-base sm:text-2xl font-bold text-emerald-400 mt-0.5 sm:mt-1">
            {configs.length}
          </p>
        </div>
        <div className="glass rounded-xl p-2 sm:p-4 min-h-[70px] sm:min-h-0">
          <p className="text-gray-400 text-[10px] sm:text-sm">Active</p>
          <p className="text-base sm:text-2xl font-bold text-green-400 mt-0.5 sm:mt-1">
            {configs.filter((c) => c.is_active && !isExpired(c.expires_at)).length}
          </p>
        </div>
        <div className="glass rounded-xl p-2 sm:p-4 min-h-[70px] sm:min-h-0">
          <p className="text-gray-400 text-[10px] sm:text-sm">Expired</p>
          <p className="text-base sm:text-2xl font-bold text-red-400 mt-0.5 sm:mt-1">
            {configs.filter((c) => isExpired(c.expires_at)).length}
          </p>
        </div>
      </div>

      {/* Expiry Warning Banners */}
      {(() => {
        const expiredConfigs = configs.filter((c) => isExpired(c.expires_at));
        const expiringConfigs = configs.filter((c) => {
          if (!c.expires_at || isExpired(c.expires_at)) return false;
          const days = getDaysRemaining(c.expires_at);
          return days !== null && days <= 3;
        });

        return (
          <>
            {/* Expired Configs Banner */}
            {expiredConfigs.length > 0 && (
              <div className="relative overflow-hidden rounded-xl border border-red-500/30 bg-gradient-to-r from-red-500/10 via-red-500/5 to-orange-500/10 p-4 sm:p-5">
                <div className="absolute inset-0 bg-gradient-to-r from-red-500/5 to-orange-500/5 animate-pulse" />
                <div className="relative flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <div className="flex items-center gap-3 flex-1">
                    <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-red-500/20 flex items-center justify-center">
                      <AlertCircle className="w-6 h-6 text-red-400" />
                    </div>
                    <div>
                      <h3 className="font-bold text-red-400 text-sm sm:text-base">
                        {expiredConfigs.length} Config{expiredConfigs.length > 1 ? 's' : ''} Expired
                      </h3>
                      <p className="text-gray-400 text-xs sm:text-sm">
                        Your expired configs will be removed in 7 days. Renew now to continue using VPN.
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/dashboard/packages"
                    className="flex-shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-red-500 to-orange-500 text-white font-semibold text-sm hover:opacity-90 transition-opacity"
                  >
                    <Package className="w-4 h-4" />
                    Renew Now
                  </Link>
                </div>
              </div>
            )}

            {/* Expiring Soon Banner */}
            {expiringConfigs.length > 0 && expiredConfigs.length === 0 && (
              <div className="relative overflow-hidden rounded-xl border border-yellow-500/30 bg-gradient-to-r from-yellow-500/10 via-yellow-500/5 to-orange-500/10 p-4 sm:p-5">
                <div className="relative flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <div className="flex items-center gap-3 flex-1">
                    <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-yellow-500/20 flex items-center justify-center">
                      <AlertTriangle className="w-6 h-6 text-yellow-400" />
                    </div>
                    <div>
                      <h3 className="font-bold text-yellow-400 text-sm sm:text-base">
                        {expiringConfigs.length} Config{expiringConfigs.length > 1 ? 's' : ''} Expiring Soon
                      </h3>
                      <p className="text-gray-400 text-xs sm:text-sm">
                        {expiringConfigs.map(c => `"${c.config_name}" (${getDaysRemaining(c.expires_at)} days)`).join(', ')}
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/dashboard/packages"
                    className="flex-shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-yellow-500 to-orange-500 text-black font-semibold text-sm hover:opacity-90 transition-opacity"
                  >
                    <Package className="w-4 h-4" />
                    Extend Now
                  </Link>
                </div>
              </div>
            )}
          </>
        );
      })()}

      {/* Configs List */}
      {Object.keys(groupedConfigs).length === 0 ? (
        <div className="glass rounded-2xl p-8 sm:p-12 text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-emerald-500/20 flex items-center justify-center">
            <FileText className="w-8 h-8 text-emerald-400" />
          </div>
          <h3 className="text-xl font-semibold mb-2">No Configs Yet</h3>
          <p className="text-gray-400 mb-6">
            Purchase a package to get your V2Ray configs
          </p>
          <Link
            href="/dashboard/packages"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 font-semibold hover:opacity-90 transition-opacity"
          >
            <ShoppingBag className="w-5 h-5" />
            Browse Packages
          </Link>
        </div>
      ) : (
        <div className="space-y-4 sm:space-y-6">
          {Object.entries(groupedConfigs).map(([orderId, group]) => (
            <div key={orderId} className="glass rounded-xl sm:rounded-2xl overflow-hidden">
              {/* Order Header */}
              <div className="p-3 sm:p-5 border-b border-white/10 bg-white/5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                    <span className="text-xl sm:text-2xl flex-shrink-0">{group.server?.flag}</span>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-sm sm:text-base truncate">{group.order?.package?.name}</h3>
                      <p className="text-gray-400 text-xs sm:text-sm truncate">
                        {group.server?.name} • {group.server?.location}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-1 rounded text-[10px] sm:text-xs font-medium border whitespace-nowrap flex-shrink-0 ${
                      group.server?.server_tier === "highend"
                        ? "bg-yellow-500/20 text-yellow-400 border-yellow-500/30"
                        : "bg-gray-500/20 text-gray-400 border-gray-500/30"
                    }`}
                  >
                    {group.server?.server_tier === "highend" ? "High-End" : "Low-End"}
                  </span>
                </div>
              </div>

              {/* Config Toggles */}
              <div className="divide-y divide-white/5">
                {group.configs.map((config) => {
                  const expanded = expandedConfigs.has(config.id);
                  const expired = isExpired(config.expires_at);
                  const daysRemaining = getDaysRemaining(config.expires_at);

                  return (
                    <div key={config.id} className="p-3 sm:p-5">
                      {/* Config Toggle Header */}
                      <button
                        onClick={() => toggleExpand(config.id)}
                        className="w-full flex items-center justify-between gap-2 sm:gap-4"
                      >
                        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                          {/* ISP Logo or Config Type Icon */}
                          {config.order?.package?.isp && ISP_CONFIG[config.order.package.isp] ? (
                            <div
                              className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0 bg-white/10 p-1.5"
                              style={{ borderColor: ISP_CONFIG[config.order.package.isp].color, borderWidth: 2 }}
                            >
                              <Image
                                src={ISP_CONFIG[config.order.package.isp].logo}
                                alt={ISP_CONFIG[config.order.package.isp].name}
                                width={28}
                                height={28}
                                className="object-contain"
                              />
                            </div>
                          ) : (
                            <div
                              className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0 ${
                                expired
                                  ? "bg-red-500/20"
                                  : config.config_type === "highend"
                                    ? "bg-yellow-500/20"
                                    : config.config_type === "torrent"
                                      ? "bg-purple-500/20"
                                      : "bg-emerald-500/20"
                              }`}
                            >
                              {getConfigTypeIcon(config.config_type)}
                            </div>
                          )}
                          <div className="text-left min-w-0 flex-1">
                            <p className="font-medium text-sm sm:text-base truncate max-w-[120px] sm:max-w-none">{config.config_name}</p>
                            <div className="flex items-center gap-1.5 sm:gap-2 text-xs text-gray-400 flex-wrap">
                              <span
                                className={`inline-flex items-center px-1.5 sm:px-2 py-0.5 rounded text-[10px] sm:text-xs font-medium border whitespace-nowrap ${getConfigTypeBadge(
                                  config.config_type
                                )}`}
                              >
                                {config.config_type}
                              </span>
                              {expired ? (
                                <span className="text-red-400 whitespace-nowrap">{daysRemaining} days left</span>
                              ) : daysRemaining !== null ? (
                                <span className="text-green-400 whitespace-nowrap">
                                  {daysRemaining} days left
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
                          {expired ? (
                            <Link
                              href="/dashboard/packages"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-red-500 to-orange-500 text-white text-xs sm:text-sm font-semibold hover:opacity-90 transition-opacity"
                            >
                              <Package className="w-3.5 h-3.5" />
                              Renew
                            </Link>
                          ) : (
                            <>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setQrConfig(config);
                                }}
                                className="p-1.5 sm:p-2 rounded-lg bg-purple-500/20 text-purple-400 hover:bg-purple-500/30 transition-colors"
                                title="Show QR Code"
                              >
                                <QrCode className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  copyConfig(config);
                                }}
                                className="p-1.5 sm:p-2 rounded-lg bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 transition-colors"
                                title="Copy Config"
                              >
                                {copiedId === config.id ? (
                                  <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                )}
                              </button>
                            </>
                          )}
                          {expanded ? (
                            <ChevronUp className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400" />
                          ) : (
                            <ChevronDown className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400" />
                          )}
                        </div>
                      </button>

                      {/* Expanded Config Details */}
                      {expanded && (
                        <div className="mt-4 space-y-4">
                          {/* Traffic Statistics Section */}
                          {loadingTraffic.has(config.id) ? (
                            <div className="p-6 rounded-xl bg-white/5 border border-gray-700 flex items-center justify-center gap-2">
                              <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
                              <span className="text-gray-400">Loading traffic statistics...</span>
                            </div>
                          ) : trafficData[config.id] ? (
                            <div className="rounded-xl bg-gradient-to-br from-[#0d1512] to-[#0a0f0d] border border-emerald-500/20 overflow-hidden">
                              {/* Stats Header */}
                              <div className="p-4 border-b border-white/10 flex items-center justify-between">
                                <h4 className="font-semibold text-emerald-400 flex items-center gap-2">
                                  <TrendingUp className="w-5 h-5" />
                                  Traffic Statistics
                                </h4>
                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      refreshTrafficData(config);
                                    }}
                                    className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors text-gray-400 hover:text-white"
                                    title="Refresh"
                                  >
                                    <RefreshCw className="w-4 h-4" />
                                  </button>
                                  <span
                                    className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full font-medium ${
                                      trafficData[config.id]!.enable
                                        ? "bg-green-500/20 text-green-400 border border-green-500/30"
                                        : "bg-red-500/20 text-red-400 border border-red-500/30"
                                    }`}
                                  >
                                    {trafficData[config.id]!.enable ? (
                                      <>
                                        <Wifi className="w-3.5 h-3.5" />
                                        Active
                                      </>
                                    ) : (
                                      <>
                                        <WifiOff className="w-3.5 h-3.5" />
                                        Disabled
                                      </>
                                    )}
                                  </span>
                                </div>
                              </div>

                              {/* Main Stats Grid */}
                              <div className="p-4">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                                  {/* Upload Stats with Progress Bar */}
                                  <div className="bg-white/5 rounded-xl p-4 border border-white/5">
                                    <div className="flex items-center justify-between mb-3">
                                      <div className="flex items-center gap-2">
                                        <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                                          <ArrowUp className="w-5 h-5 text-blue-400" />
                                        </div>
                                        <div>
                                          <p className="text-xs text-gray-400">Upload</p>
                                          <p className="text-lg font-bold text-blue-400">
                                            {formatBytes(trafficData[config.id]!.upload)}
                                          </p>
                                        </div>
                                      </div>
                                    </div>
                                    {/* Upload Progress Bar */}
                                    <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                                      <div
                                        className="h-full bg-gradient-to-r from-blue-500 to-blue-400 rounded-full transition-all duration-500"
                                        style={{
                                          width: `${calculatePercentage(
                                            trafficData[config.id]!.upload,
                                            trafficData[config.id]!.upload + trafficData[config.id]!.download
                                          )}%`,
                                        }}
                                      />
                                    </div>
                                    <p className="text-xs text-gray-500 mt-2">
                                      {calculatePercentage(
                                        trafficData[config.id]!.upload,
                                        trafficData[config.id]!.upload + trafficData[config.id]!.download
                                      ).toFixed(1)}% of total traffic
                                    </p>
                                  </div>

                                  {/* Download Stats with Progress Bar */}
                                  <div className="bg-white/5 rounded-xl p-4 border border-white/5">
                                    <div className="flex items-center justify-between mb-3">
                                      <div className="flex items-center gap-2">
                                        <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
                                          <ArrowDown className="w-5 h-5 text-green-400" />
                                        </div>
                                        <div>
                                          <p className="text-xs text-gray-400">Download</p>
                                          <p className="text-lg font-bold text-green-400">
                                            {formatBytes(trafficData[config.id]!.download)}
                                          </p>
                                        </div>
                                      </div>
                                    </div>
                                    {/* Download Progress Bar */}
                                    <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                                      <div
                                        className="h-full bg-gradient-to-r from-green-500 to-emerald-400 rounded-full transition-all duration-500"
                                        style={{
                                          width: `${calculatePercentage(
                                            trafficData[config.id]!.download,
                                            trafficData[config.id]!.upload + trafficData[config.id]!.download
                                          )}%`,
                                        }}
                                      />
                                    </div>
                                    <p className="text-xs text-gray-500 mt-2">
                                      {calculatePercentage(
                                        trafficData[config.id]!.download,
                                        trafficData[config.id]!.upload + trafficData[config.id]!.download
                                      ).toFixed(1)}% of total traffic
                                    </p>
                                  </div>
                                </div>

                                {/* Visual Comparison Bar Chart */}
                                <div className="bg-white/5 rounded-xl p-4 border border-white/5 mb-4">
                                  <p className="text-xs text-gray-400 mb-3">Traffic Comparison</p>
                                  <div className="flex items-end gap-4 h-24">
                                    {/* Upload Bar */}
                                    <div className="flex-1 flex flex-col items-center">
                                      <div className="w-full max-w-[60px] bg-white/10 rounded-t-lg overflow-hidden flex flex-col-reverse h-20">
                                        <div
                                          className="w-full bg-gradient-to-t from-blue-600 to-blue-400 transition-all duration-700"
                                          style={{
                                            height: `${Math.max(
                                              calculatePercentage(
                                                trafficData[config.id]!.upload,
                                                Math.max(trafficData[config.id]!.upload, trafficData[config.id]!.download)
                                              ),
                                              5
                                            )}%`,
                                          }}
                                        />
                                      </div>
                                      <p className="text-xs text-blue-400 mt-2 font-medium">Upload</p>
                                    </div>
                                    {/* Download Bar */}
                                    <div className="flex-1 flex flex-col items-center">
                                      <div className="w-full max-w-[60px] bg-white/10 rounded-t-lg overflow-hidden flex flex-col-reverse h-20">
                                        <div
                                          className="w-full bg-gradient-to-t from-green-600 to-green-400 transition-all duration-700"
                                          style={{
                                            height: `${Math.max(
                                              calculatePercentage(
                                                trafficData[config.id]!.download,
                                                Math.max(trafficData[config.id]!.upload, trafficData[config.id]!.download)
                                              ),
                                              5
                                            )}%`,
                                          }}
                                        />
                                      </div>
                                      <p className="text-xs text-green-400 mt-2 font-medium">Download</p>
                                    </div>
                                    {/* Total Bar */}
                                    <div className="flex-1 flex flex-col items-center">
                                      <div className="w-full max-w-[60px] bg-white/10 rounded-t-lg overflow-hidden flex flex-col-reverse h-20">
                                        <div
                                          className="w-full bg-gradient-to-t from-yellow-600 to-yellow-400 transition-all duration-700"
                                          style={{ height: "100%" }}
                                        />
                                      </div>
                                      <p className="text-xs text-yellow-400 mt-2 font-medium">Total</p>
                                    </div>
                                  </div>
                                  <p className="text-center text-sm text-gray-400 mt-3">
                                    Total Used: <span className="text-yellow-400 font-semibold">{formatBytes(trafficData[config.id]!.upload + trafficData[config.id]!.download)}</span>
                                  </p>
                                </div>

                                {/* Info Cards Row */}
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                  {/* Total Data Limit */}
                                  <div className="bg-white/5 rounded-lg p-3 border border-white/5">
                                    <div className="flex items-center gap-1.5 text-xs text-gray-400 mb-1">
                                      <Activity className="w-3 h-3 text-yellow-400" />
                                      Data Limit
                                    </div>
                                    <p className="font-semibold text-yellow-400">
                                      {trafficData[config.id]!.total === 0
                                        ? "Unlimited"
                                        : formatBytes(trafficData[config.id]!.total)}
                                    </p>
                                  </div>

                                  {/* Last Online */}
                                  <div className="bg-white/5 rounded-lg p-3 border border-white/5">
                                    <div className="flex items-center gap-1.5 text-xs text-gray-400 mb-1">
                                      <Clock className="w-3 h-3 text-purple-400" />
                                      Last Online
                                    </div>
                                    <p className="font-semibold text-purple-400 text-sm">
                                      {formatLastOnline(trafficData[config.id]!.lastOnline)}
                                    </p>
                                  </div>

                                  {/* Panel Expiry */}
                                  <div className="bg-white/5 rounded-lg p-3 border border-white/5">
                                    <div className="flex items-center gap-1.5 text-xs text-gray-400 mb-1">
                                      <Timer className="w-3 h-3 text-cyan-400" />
                                      Panel Expiry
                                    </div>
                                    <p className="font-semibold text-cyan-400 text-sm">
                                      {formatExpiryDate(trafficData[config.id]!.expiryTime)}
                                    </p>
                                  </div>

                                  {/* Config Expiry */}
                                  <div className={`bg-white/5 rounded-lg p-3 border ${
                                    getExpiryStatus(config.expires_at).urgent
                                      ? "border-orange-500/30"
                                      : "border-white/5"
                                  }`}>
                                    <div className="flex items-center gap-1.5 text-xs text-gray-400 mb-1">
                                      <Calendar className="w-3 h-3 text-orange-400" />
                                      Subscription
                                    </div>
                                    <p className={`font-semibold text-sm flex items-center gap-1 ${getExpiryStatus(config.expires_at).color}`}>
                                      {getExpiryStatus(config.expires_at).urgent && (
                                        <AlertTriangle className="w-3 h-3" />
                                      )}
                                      {getExpiryStatus(config.expires_at).text}
                                    </p>
                                  </div>
                                </div>

                                {/* Usage Progress if data limit exists */}
                                {trafficData[config.id]!.total > 0 && (
                                  <div className="mt-4 bg-white/5 rounded-xl p-4 border border-white/5">
                                    <div className="flex items-center justify-between mb-2">
                                      <p className="text-sm text-gray-400">Data Usage</p>
                                      <p className="text-sm font-medium">
                                        <span className="text-white">
                                          {formatBytes(trafficData[config.id]!.upload + trafficData[config.id]!.download)}
                                        </span>
                                        <span className="text-gray-500"> / </span>
                                        <span className="text-emerald-400">
                                          {formatBytes(trafficData[config.id]!.total)}
                                        </span>
                                      </p>
                                    </div>
                                    <div className="h-3 bg-white/10 rounded-full overflow-hidden">
                                      <div
                                        className={`h-full rounded-full transition-all duration-700 ${
                                          calculatePercentage(
                                            trafficData[config.id]!.upload + trafficData[config.id]!.download,
                                            trafficData[config.id]!.total
                                          ) > 90
                                            ? "bg-gradient-to-r from-red-500 to-orange-500"
                                            : calculatePercentage(
                                                trafficData[config.id]!.upload + trafficData[config.id]!.download,
                                                trafficData[config.id]!.total
                                              ) > 70
                                              ? "bg-gradient-to-r from-yellow-500 to-orange-400"
                                              : "bg-gradient-to-r from-emerald-500 to-teal-400"
                                        }`}
                                        style={{
                                          width: `${calculatePercentage(
                                            trafficData[config.id]!.upload + trafficData[config.id]!.download,
                                            trafficData[config.id]!.total
                                          )}%`,
                                        }}
                                      />
                                    </div>
                                    <p className="text-xs text-gray-500 mt-2 text-right">
                                      {calculatePercentage(
                                        trafficData[config.id]!.upload + trafficData[config.id]!.download,
                                        trafficData[config.id]!.total
                                      ).toFixed(1)}% used
                                    </p>
                                  </div>
                                )}
                              </div>
                            </div>
                          ) : trafficData[config.id] === null ? (
                            <div className="p-4 rounded-xl bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-sm flex items-center justify-center gap-2">
                              <AlertTriangle className="w-4 h-4" />
                              Traffic data unavailable - Panel email may not be configured
                            </div>
                          ) : null}

                          {/* Config Data */}
                          <div
                            className={`p-4 rounded-xl font-mono text-sm break-all ${
                              expired
                                ? "bg-red-500/10 border border-red-500/30"
                                : "bg-white/5 border border-gray-700"
                            }`}
                          >
                            {expired ? (
                              <p className="text-red-400 text-center">
                                This config has expired
                              </p>
                            ) : (
                              <p className="text-gray-300 whitespace-pre-wrap">
                                {config.config_data}
                              </p>
                            )}
                          </div>

                          {/* Config Info */}
                          <div className="flex flex-wrap gap-4 text-sm text-gray-400">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-4 h-4" />
                              Created: {formatDate(config.created_at)}
                            </span>
                            {config.expires_at && (
                              <span className="flex items-center gap-1">
                                <Clock className="w-4 h-4" />
                                Expires: {formatDate(config.expires_at)}
                              </span>
                            )}
                            <span className="flex items-center gap-1">
                              <Download className="w-4 h-4" />
                              Downloads: {config.downloads}
                            </span>
                          </div>

                          {/* Mobile Action Buttons */}
                          {!expired && (
                            <div className="flex gap-2 sm:hidden">
                              <button
                                onClick={() => setQrConfig(config)}
                                className="flex-1 py-3 rounded-xl bg-purple-500/20 text-purple-400 font-medium flex items-center justify-center gap-2"
                              >
                                <QrCode className="w-5 h-5" />
                                QR Code
                              </button>
                              <button
                                onClick={() => copyConfig(config)}
                                className="flex-1 py-3 rounded-xl bg-emerald-500/20 text-emerald-400 font-medium flex items-center justify-center gap-2"
                              >
                                {copiedId === config.id ? (
                                  <>
                                    <Check className="w-5 h-5" />
                                    Copied!
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-5 h-5" />
                                    Copy
                                  </>
                                )}
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* QR Code Modal */}
      {qrConfig && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => setQrConfig(null)}
        >
          <div
            className="glass rounded-2xl p-6 max-w-sm w-full space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <QrCode className="w-5 h-5 text-purple-400" />
                QR Code
              </h3>
              <button
                onClick={() => setQrConfig(null)}
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-gray-400 truncate">{qrConfig.config_name}</p>

            <div className="flex justify-center p-4 bg-white rounded-xl">
              <QRCodeSVG
                value={qrConfig.config_data}
                size={200}
                level="M"
                includeMargin={true}
              />
            </div>

            <p className="text-xs text-gray-500 text-center">
              Scan this QR code with your V2Ray app to import the config
            </p>

            <div className="flex gap-2">
              <button
                onClick={() => {
                  copyConfig(qrConfig);
                }}
                className="flex-1 py-3 rounded-xl bg-emerald-500/20 text-emerald-400 font-medium flex items-center justify-center gap-2 hover:bg-emerald-500/30 transition-colors"
              >
                {copiedId === qrConfig.id ? (
                  <>
                    <Check className="w-5 h-5" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-5 h-5" />
                    Copy Config
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
