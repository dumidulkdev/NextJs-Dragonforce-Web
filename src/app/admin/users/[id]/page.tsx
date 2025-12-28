"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Phone,
  Calendar,
  Shield,
  CheckCircle,
  XCircle,
  Loader2,
  Package,
  CreditCard,
  Server,
  FileText,
  User,
  Clock,
  Hash,
  ArrowUp,
  ArrowDown,
  Activity,
  Wifi,
  WifiOff,
  TrendingUp,
  Timer,
  AlertTriangle,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Eye,
} from "lucide-react";
import toast from "react-hot-toast";

interface UserBasic {
  id: string;
  phone: string;
  name: string | null;
  is_verified: boolean;
  is_active: boolean;
  is_admin: boolean;
  created_at: string;
}

interface Subscription {
  id: string;
  status: string;
  start_date: string;
  end_date: string;
  packages: {
    name: string;
    price: number;
  };
}

interface Order {
  id: string;
  quantity: number;
  unit_price: number;
  tier_fee: number;
  server_tier: string;
  discount_amount: number;
  discount_percentage: number;
  total_price: number;
  promo_code: string | null;
  verification_token: string;
  status: string;
  admin_notes: string | null;
  created_at: string;
  processed_at: string | null;
  packages: {
    name: string;
    price: number;
    duration_days: number;
  };
  servers: {
    name: string;
    flag: string;
    server_tier: string;
  };
}

interface Config {
  id: string;
  config_name: string;
  config_type: string;
  config_data: string;
  is_active: boolean;
  downloads: number;
  created_at: string;
  expires_at: string | null;
  panel_email: string | null;
  servers: {
    name: string;
    flag: string;
    location: string;
    country_code: string;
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

export default function UserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [user, setUser] = useState<UserBasic | null>(null);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [configs, setConfigs] = useState<Config[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<
    "overview" | "subscriptions" | "purchases" | "configs"
  >("overview");

  // Traffic data state
  const [expandedConfigs, setExpandedConfigs] = useState<Set<string>>(new Set());
  const [trafficData, setTrafficData] = useState<Record<string, TrafficData | null>>({});
  const [loadingTraffic, setLoadingTraffic] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchUser();
  }, [id]);

  // Auto-refresh traffic data for expanded configs every 30 seconds
  useEffect(() => {
    if (expandedConfigs.size === 0) return;

    const interval = setInterval(() => {
      expandedConfigs.forEach((configId) => {
        fetchTrafficDataForce(configId);
      });
    }, 30000);

    return () => clearInterval(interval);
  }, [expandedConfigs]);

  // Force fetch traffic data (ignores cache)
  const fetchTrafficDataForce = async (configId: string) => {
    if (loadingTraffic.has(configId)) return;

    setLoadingTraffic((prev) => new Set(prev).add(configId));

    try {
      const res = await fetch(`/api/admin/configs/${configId}/traffic`);
      const data = await res.json();

      if (data.success && data.traffic) {
        setTrafficData((prev) => ({
          ...prev,
          [configId]: data.traffic,
        }));
      } else {
        setTrafficData((prev) => ({
          ...prev,
          [configId]: null,
        }));
      }
    } catch (error) {
      console.error("Failed to fetch traffic:", error);
    } finally {
      setLoadingTraffic((prev) => {
        const newSet = new Set(prev);
        newSet.delete(configId);
        return newSet;
      });
    }
  };

  // Fetch traffic data for a config
  const fetchTrafficData = async (configId: string) => {
    if (loadingTraffic.has(configId) || trafficData[configId] !== undefined) {
      return;
    }

    setLoadingTraffic((prev) => new Set(prev).add(configId));

    try {
      const res = await fetch(`/api/admin/configs/${configId}/traffic`);
      const data = await res.json();

      if (data.success && data.traffic) {
        setTrafficData((prev) => ({
          ...prev,
          [configId]: data.traffic,
        }));
      } else {
        setTrafficData((prev) => ({
          ...prev,
          [configId]: null,
        }));
      }
    } catch (error) {
      console.error("Failed to fetch traffic:", error);
      setTrafficData((prev) => ({
        ...prev,
        [configId]: null,
      }));
    } finally {
      setLoadingTraffic((prev) => {
        const newSet = new Set(prev);
        newSet.delete(configId);
        return newSet;
      });
    }
  };

  const toggleConfigExpand = (configId: string) => {
    setExpandedConfigs((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(configId)) {
        newSet.delete(configId);
      } else {
        newSet.add(configId);
        fetchTrafficData(configId);
      }
      return newSet;
    });
  };

  const refreshTrafficData = async (configId: string) => {
    setTrafficData((prev) => {
      const newData = { ...prev };
      delete newData[configId];
      return newData;
    });
    await fetchTrafficData(configId);
    toast.success("Traffic data refreshed!");
  };

  // Helper functions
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
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  const formatExpiryDate = (expiryTime: number): string => {
    if (expiryTime === 0) return "Unlimited";
    return new Date(expiryTime).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const calculatePercentage = (value: number, total: number): number => {
    if (total === 0) return 0;
    return Math.min((value / total) * 100, 100);
  };

  const getExpiryStatus = (expiresAt: string | null): { text: string; color: string; urgent: boolean } => {
    if (!expiresAt) return { text: "No expiry", color: "text-gray-400", urgent: false };
    const now = new Date();
    const expiry = new Date(expiresAt);
    const daysLeft = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    if (daysLeft < 0) return { text: "Expired", color: "text-red-400", urgent: true };
    if (daysLeft === 0) return { text: "Expires today!", color: "text-red-400", urgent: true };
    if (daysLeft <= 3) return { text: `${daysLeft}d left`, color: "text-orange-400", urgent: true };
    if (daysLeft <= 7) return { text: `${daysLeft}d left`, color: "text-yellow-400", urgent: false };
    return { text: `${daysLeft}d left`, color: "text-green-400", urgent: false };
  };
  const fetchUser = async () => {
    try {
      const response = await fetch(`/api/admin/users/${id}`);
      if (!response.ok) {
        throw new Error("User not found");
      }
      const data = await response.json();
      setUser(data.user);
      setSubscriptions(data.subscriptions || []);
      setOrders(data.orders || []);
      setConfigs(data.configs || []);
    } catch (error) {
      toast.error("Failed to fetch user");
      router.push("/admin/users");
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

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatPhone = (phone: string) => {
    if (phone.startsWith("94")) {
      return `+${phone.slice(0, 2)} ${phone.slice(2, 4)} ${phone.slice(4, 7)} ${phone.slice(7)}`;
    }
    return phone;
  };

  const formatCurrency = (amount: number) => {
    return `Rs. ${amount.toLocaleString()}`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const tabs = [
    { id: "overview", label: "Overview", icon: User },
    {
      id: "subscriptions",
      label: "Subscriptions",
      icon: Package,
      count: subscriptions.length,
    },
    {
      id: "purchases",
      label: "Purchases",
      icon: CreditCard,
      count: orders.length,
    },
    { id: "configs", label: "Configs", icon: FileText, count: configs.length },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          href="/admin/users"
          className="p-2 hover:bg-white/10 rounded-lg transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold">User Details</h1>
          <p className="text-gray-400 text-sm">
            View user information and activity
          </p>
        </div>
      </div>

      {/* User Card */}
      <div className="p-4 sm:p-6 bg-white/5 border border-gray-800 rounded-2xl">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 flex items-center justify-center text-black text-xl sm:text-2xl font-bold flex-shrink-0">
            {user.name ? user.name[0].toUpperCase() : user.phone.slice(-2)}
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-lg sm:text-xl font-semibold truncate">
              {user.name || "No Name"}
            </h2>
            <div className="flex items-center gap-1.5 flex-wrap mt-1">
              {user.is_admin && (
                <span className="px-2 py-0.5 rounded-full bg-yellow-500/20 text-yellow-400 text-xs">
                  Admin
                </span>
              )}
              {/* Phone verified users are always verified (they completed OTP) */}
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-xs flex items-center gap-1">
                <CheckCircle className="w-3 h-3" />
                Verified
              </span>
              {user.is_active ? (
                <span className="px-2 py-0.5 rounded-full bg-green-500/20 text-green-400 text-xs flex items-center gap-1">
                  <CheckCircle className="w-3 h-3" />
                  Active
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 text-xs flex items-center gap-1">
                  <XCircle className="w-3 h-3" />
                  Inactive
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-2 mt-4 text-gray-400 text-sm border-t border-gray-700 pt-4">
          <div className="flex items-center gap-2">
            <Phone className="w-4 h-4" />
            <span>{formatPhone(user.phone)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            <span>Joined {formatDate(user.created_at)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Hash className="w-4 h-4" />
            <span className="font-mono text-xs">{user.id.slice(0, 8)}...</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                : "bg-white/5 text-gray-400 hover:bg-white/10 border border-transparent"
            }`}
          >
            <tab.icon className="w-4 h-4" />
            <span className="hidden sm:inline">{tab.label}</span>
            {tab.count !== undefined && tab.count > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-white/10 text-xs">
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="bg-white/5 border border-gray-800 rounded-2xl p-3 sm:p-6">
        {/* Overview Tab */}
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="p-4 bg-white/5 rounded-xl border border-gray-700">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
                  <Package className="w-5 h-5 text-purple-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold">
                    {subscriptions.length}
                  </p>
                  <p className="text-gray-400 text-sm">Subscriptions</p>
                </div>
              </div>
              <p className="text-gray-400 text-xs">
                Active:{" "}
                {subscriptions.filter((s) => s.status === "active").length}
              </p>
            </div>

            <div className="p-4 bg-white/5 rounded-xl border border-gray-700">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
                  <CreditCard className="w-5 h-5 text-green-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{orders.length}</p>
                  <p className="text-gray-400 text-sm">Purchases</p>
                </div>
              </div>
              <p className="text-gray-400 text-xs">
                Total Spent:{" "}
                {formatCurrency(
                  orders
                    .filter((o) => o.status === "completed" || o.status === "approved")
                    .reduce((sum, o) => sum + o.total_price, 0)
                )}
              </p>
            </div>

            <div className="p-4 bg-white/5 rounded-xl border border-gray-700">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                  <FileText className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{configs.length}</p>
                  <p className="text-gray-400 text-sm">Config Files</p>
                </div>
              </div>
              <p className="text-gray-400 text-xs">
                Active:{" "}
                {configs.filter((c) => c.is_active).length}
              </p>
            </div>
          </div>
        )}

        {/* Subscriptions Tab */}
        {activeTab === "subscriptions" && (
          <div>
            {subscriptions.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <Package className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No subscriptions yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {subscriptions.map((sub) => (
                  <div
                    key={sub.id}
                    className="p-4 bg-white/5 rounded-xl border border-gray-700"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium">{sub.packages?.name || "Unknown Package"}</h4>
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs ${
                          sub.status === "active"
                            ? "bg-green-500/20 text-green-400"
                            : sub.status === "expired"
                              ? "bg-red-500/20 text-red-400"
                              : "bg-gray-500/20 text-gray-400"
                        }`}
                      >
                        {sub.status}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-4 text-sm text-gray-400">
                      <span className="flex items-center gap-1">
                        <CreditCard className="w-4 h-4" />
                        {formatCurrency(sub.packages?.price || 0)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {formatDate(sub.start_date)} - {formatDate(sub.end_date)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Purchases Tab */}
        {activeTab === "purchases" && (
          <div>
            {orders.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <CreditCard className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No purchases yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="p-4 bg-white/5 rounded-xl border border-gray-700"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">{order.servers?.flag}</span>
                        <h4 className="font-medium">{order.packages?.name || "Unknown Package"}</h4>
                        <span className="text-gray-400 text-sm">x{order.quantity}</span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs ${
                          order.status === "completed" || order.status === "approved"
                            ? "bg-green-500/20 text-green-400"
                            : order.status === "pending"
                              ? "bg-yellow-500/20 text-yellow-400"
                              : "bg-red-500/20 text-red-400"
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-4 text-sm text-gray-400">
                      <span className="flex items-center gap-1">
                        <CreditCard className="w-4 h-4" />
                        {formatCurrency(order.total_price)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Server className="w-4 h-4" />
                        {order.servers?.name || "Unknown"} ({order.servers?.server_tier || "N/A"})
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {formatDateTime(order.created_at)}
                      </span>
                      <span className="flex items-center gap-1 font-mono">
                        <Hash className="w-4 h-4" />
                        {order.verification_token}
                      </span>
                    </div>
                    {order.promo_code && (
                      <div className="mt-2">
                        <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-400 text-xs">
                          Promo: {order.promo_code} (-{order.discount_percentage}%)
                        </span>
                      </div>
                    )}
                    {order.admin_notes && (
                      <div className="mt-2 text-sm text-gray-500 italic">
                        Note: {order.admin_notes}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Configs Tab */}
        {activeTab === "configs" && (
          <div>
            {configs.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No config files yet</p>
              </div>
            ) : (
              <div className="space-y-4">
                {configs.map((config) => {
                  const isExpanded = expandedConfigs.has(config.id);
                  const traffic = trafficData[config.id];
                  const isLoadingTraffic = loadingTraffic.has(config.id);
                  const expiryStatus = getExpiryStatus(config.expires_at);

                  return (
                    <div
                      key={config.id}
                      className="bg-white/5 rounded-xl border border-gray-700 overflow-hidden"
                    >
                      {/* Config Header - Clickable */}
                      <button
                        onClick={() => toggleConfigExpand(config.id)}
                        className="w-full p-3 sm:p-4 hover:bg-white/5 transition-colors"
                      >
                        <div className="flex items-start sm:items-center justify-between gap-2">
                          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                            <span className="text-xl sm:text-2xl flex-shrink-0">{config.servers?.flag || "🌐"}</span>
                            <div className="text-left min-w-0">
                              <h4 className="font-medium text-sm sm:text-base truncate max-w-[180px] sm:max-w-none">
                                {config.config_name || "Unnamed Config"}
                              </h4>
                              <div className="flex items-center gap-1.5 text-xs text-gray-400 flex-wrap">
                                <span className="truncate max-w-[100px] sm:max-w-none">{config.servers?.name}</span>
                                <span>•</span>
                                <span className={expiryStatus.color}>{expiryStatus.text}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
                            <span
                              className={`px-1.5 sm:px-2 py-0.5 rounded-full text-[10px] sm:text-xs ${
                                config.config_type === "highend"
                                  ? "bg-yellow-500/20 text-yellow-400"
                                  : config.config_type === "torrent"
                                    ? "bg-purple-500/20 text-purple-400"
                                    : "bg-gray-500/20 text-gray-400"
                              }`}
                            >
                              {config.config_type}
                            </span>
                            <span
                              className={`px-1.5 sm:px-2 py-0.5 rounded-full text-[10px] sm:text-xs ${
                                config.is_active
                                  ? "bg-green-500/20 text-green-400"
                                  : "bg-red-500/20 text-red-400"
                              }`}
                            >
                              {config.is_active ? "Active" : "Inactive"}
                            </span>
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400" />
                            ) : (
                              <ChevronDown className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400" />
                            )}
                          </div>
                        </div>
                      </button>

                      {/* Expanded Content with Traffic Stats */}
                      {isExpanded && (
                        <div className="border-t border-gray-700 p-4 space-y-4">
                          {/* Traffic Statistics */}
                          {isLoadingTraffic ? (
                            <div className="p-6 bg-white/5 rounded-xl flex items-center justify-center gap-2">
                              <Loader2 className="w-5 h-5 animate-spin text-emerald-400" />
                              <span className="text-gray-400">Loading traffic data...</span>
                            </div>
                          ) : traffic ? (
                            <div className="bg-gradient-to-br from-[#0d1512] to-[#0a0f0d] rounded-xl border border-emerald-500/20 overflow-hidden">
                              {/* Stats Header */}
                              <div className="p-3 border-b border-white/10 flex items-center justify-between">
                                <h5 className="font-medium text-emerald-400 flex items-center gap-2 text-sm">
                                  <TrendingUp className="w-4 h-4" />
                                  Traffic Statistics
                                </h5>
                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      refreshTrafficData(config.id);
                                    }}
                                    className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 transition-colors text-gray-400 hover:text-white"
                                  >
                                    <RefreshCw className="w-3.5 h-3.5" />
                                  </button>
                                  <span
                                    className={`flex items-center gap-1 text-xs px-2 py-1 rounded-full ${
                                      traffic.enable
                                        ? "bg-green-500/20 text-green-400"
                                        : "bg-red-500/20 text-red-400"
                                    }`}
                                  >
                                    {traffic.enable ? (
                                      <>
                                        <Wifi className="w-3 h-3" />
                                        Active
                                      </>
                                    ) : (
                                      <>
                                        <WifiOff className="w-3 h-3" />
                                        Disabled
                                      </>
                                    )}
                                  </span>
                                </div>
                              </div>

                              {/* Stats Grid */}
                              <div className="p-4">
                                {/* Upload/Download with Progress */}
                                <div className="grid grid-cols-2 gap-4 mb-4">
                                  {/* Upload */}
                                  <div className="bg-white/5 rounded-lg p-3">
                                    <div className="flex items-center gap-2 mb-2">
                                      <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center">
                                        <ArrowUp className="w-4 h-4 text-blue-400" />
                                      </div>
                                      <div>
                                        <p className="text-xs text-gray-400">Upload</p>
                                        <p className="font-bold text-blue-400">{formatBytes(traffic.upload)}</p>
                                      </div>
                                    </div>
                                    <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                                      <div
                                        className="h-full bg-gradient-to-r from-blue-500 to-blue-400 rounded-full"
                                        style={{
                                          width: `${calculatePercentage(traffic.upload, traffic.upload + traffic.download)}%`,
                                        }}
                                      />
                                    </div>
                                  </div>

                                  {/* Download */}
                                  <div className="bg-white/5 rounded-lg p-3">
                                    <div className="flex items-center gap-2 mb-2">
                                      <div className="w-8 h-8 rounded-lg bg-green-500/20 flex items-center justify-center">
                                        <ArrowDown className="w-4 h-4 text-green-400" />
                                      </div>
                                      <div>
                                        <p className="text-xs text-gray-400">Download</p>
                                        <p className="font-bold text-green-400">{formatBytes(traffic.download)}</p>
                                      </div>
                                    </div>
                                    <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                                      <div
                                        className="h-full bg-gradient-to-r from-green-500 to-emerald-400 rounded-full"
                                        style={{
                                          width: `${calculatePercentage(traffic.download, traffic.upload + traffic.download)}%`,
                                        }}
                                      />
                                    </div>
                                  </div>
                                </div>

                                {/* Visual Bar Chart */}
                                <div className="bg-white/5 rounded-lg p-3 mb-4">
                                  <p className="text-xs text-gray-400 mb-2">Traffic Comparison</p>
                                  <div className="flex items-end gap-3 h-16">
                                    <div className="flex-1 flex flex-col items-center">
                                      <div className="w-full max-w-[40px] bg-white/10 rounded-t overflow-hidden flex flex-col-reverse h-12">
                                        <div
                                          className="w-full bg-gradient-to-t from-blue-600 to-blue-400"
                                          style={{
                                            height: `${Math.max(calculatePercentage(traffic.upload, Math.max(traffic.upload, traffic.download)), 5)}%`,
                                          }}
                                        />
                                      </div>
                                      <p className="text-[10px] text-blue-400 mt-1">Upload</p>
                                    </div>
                                    <div className="flex-1 flex flex-col items-center">
                                      <div className="w-full max-w-[40px] bg-white/10 rounded-t overflow-hidden flex flex-col-reverse h-12">
                                        <div
                                          className="w-full bg-gradient-to-t from-green-600 to-green-400"
                                          style={{
                                            height: `${Math.max(calculatePercentage(traffic.download, Math.max(traffic.upload, traffic.download)), 5)}%`,
                                          }}
                                        />
                                      </div>
                                      <p className="text-[10px] text-green-400 mt-1">Download</p>
                                    </div>
                                    <div className="flex-1 flex flex-col items-center">
                                      <div className="w-full max-w-[40px] bg-white/10 rounded-t overflow-hidden flex flex-col-reverse h-12">
                                        <div
                                          className="w-full bg-gradient-to-t from-yellow-600 to-yellow-400"
                                          style={{ height: "100%" }}
                                        />
                                      </div>
                                      <p className="text-[10px] text-yellow-400 mt-1">Total</p>
                                    </div>
                                  </div>
                                  <p className="text-center text-xs text-gray-400 mt-2">
                                    Total: <span className="text-yellow-400 font-medium">{formatBytes(traffic.upload + traffic.download)}</span>
                                  </p>
                                </div>

                                {/* Info Cards */}
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                  <div className="bg-white/5 rounded-lg p-2">
                                    <p className="text-[10px] text-gray-400 flex items-center gap-1">
                                      <Activity className="w-3 h-3 text-yellow-400" />
                                      Data Limit
                                    </p>
                                    <p className="text-xs font-medium text-yellow-400">
                                      {traffic.total === 0 ? "Unlimited" : formatBytes(traffic.total)}
                                    </p>
                                  </div>
                                  <div className="bg-white/5 rounded-lg p-2">
                                    <p className="text-[10px] text-gray-400 flex items-center gap-1">
                                      <Clock className="w-3 h-3 text-purple-400" />
                                      Last Online
                                    </p>
                                    <p className="text-xs font-medium text-purple-400">
                                      {formatLastOnline(traffic.lastOnline)}
                                    </p>
                                  </div>
                                  <div className="bg-white/5 rounded-lg p-2">
                                    <p className="text-[10px] text-gray-400 flex items-center gap-1">
                                      <Timer className="w-3 h-3 text-cyan-400" />
                                      Panel Expiry
                                    </p>
                                    <p className="text-xs font-medium text-cyan-400">
                                      {formatExpiryDate(traffic.expiryTime)}
                                    </p>
                                  </div>
                                  <div className={`bg-white/5 rounded-lg p-2 ${expiryStatus.urgent ? "border border-orange-500/30" : ""}`}>
                                    <p className="text-[10px] text-gray-400 flex items-center gap-1">
                                      <Calendar className="w-3 h-3 text-orange-400" />
                                      Subscription
                                    </p>
                                    <p className={`text-xs font-medium flex items-center gap-1 ${expiryStatus.color}`}>
                                      {expiryStatus.urgent && <AlertTriangle className="w-3 h-3" />}
                                      {expiryStatus.text}
                                    </p>
                                  </div>
                                </div>

                                {/* Data Usage Bar if limit exists */}
                                {traffic.total > 0 && (
                                  <div className="mt-3 bg-white/5 rounded-lg p-3">
                                    <div className="flex items-center justify-between mb-1">
                                      <p className="text-xs text-gray-400">Data Usage</p>
                                      <p className="text-xs">
                                        <span className="text-white">{formatBytes(traffic.upload + traffic.download)}</span>
                                        <span className="text-gray-500"> / </span>
                                        <span className="text-emerald-400">{formatBytes(traffic.total)}</span>
                                      </p>
                                    </div>
                                    <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                                      <div
                                        className={`h-full rounded-full ${
                                          calculatePercentage(traffic.upload + traffic.download, traffic.total) > 90
                                            ? "bg-gradient-to-r from-red-500 to-orange-500"
                                            : calculatePercentage(traffic.upload + traffic.download, traffic.total) > 70
                                              ? "bg-gradient-to-r from-yellow-500 to-orange-400"
                                              : "bg-gradient-to-r from-emerald-500 to-teal-400"
                                        }`}
                                        style={{
                                          width: `${calculatePercentage(traffic.upload + traffic.download, traffic.total)}%`,
                                        }}
                                      />
                                    </div>
                                    <p className="text-[10px] text-gray-500 mt-1 text-right">
                                      {calculatePercentage(traffic.upload + traffic.download, traffic.total).toFixed(1)}% used
                                    </p>
                                  </div>
                                )}
                              </div>
                            </div>
                          ) : traffic === null ? (
                            <div className="p-4 bg-yellow-500/10 rounded-xl border border-yellow-500/20 text-yellow-400 text-sm flex items-center gap-2">
                              <AlertTriangle className="w-4 h-4" />
                              Traffic data unavailable - Panel email may not be configured
                            </div>
                          ) : null}

                          {/* Config Details */}
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                            <div className="bg-white/5 rounded-lg p-3">
                              <p className="text-xs text-gray-400 mb-1">Server</p>
                              <p className="font-medium">{config.servers?.name || "Unknown"}</p>
                            </div>
                            <div className="bg-white/5 rounded-lg p-3">
                              <p className="text-xs text-gray-400 mb-1">Location</p>
                              <p className="font-medium">{config.servers?.location || "Unknown"}</p>
                            </div>
                            <div className="bg-white/5 rounded-lg p-3">
                              <p className="text-xs text-gray-400 mb-1">Created</p>
                              <p className="font-medium">{formatDate(config.created_at)}</p>
                            </div>
                            <div className="bg-white/5 rounded-lg p-3">
                              <p className="text-xs text-gray-400 mb-1">Downloads</p>
                              <p className="font-medium">{config.downloads || 0}</p>
                            </div>
                          </div>

                          {/* Panel Email */}
                          {config.panel_email && (
                            <div className="bg-white/5 rounded-lg p-3">
                              <p className="text-xs text-gray-400 mb-1">Panel Email (Tracking ID)</p>
                              <p className="font-mono text-sm text-emerald-400">{config.panel_email}</p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
