"use client";

import { useEffect, useState, useRef } from "react";
import {
  Shield,
  TrendingUp,
  Clock,
  Server,
  Bell,
  AlertTriangle,
  XCircle,
  Activity,
  ChevronRight,
  RefreshCw,
  Wifi,
  WifiOff,
  ArrowUpRight,
  ArrowDownRight,
  PieChart,
  X,
} from "lucide-react";
import OffersSlider from "./OffersSlider";
import Link from "next/link";

interface DashboardHomeProps {
  user: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
  onNavigate?: (tab: string) => void;
}

interface DashboardStats {
  activeConfigs: number;
  daysRemaining: number;
  totalBandwidth: number; // in bytes
  serverAccess: number;
}

interface ServerStats {
  online: number;
  offline: number;
  maintenance: number;
  total: number;
}

interface Alert {
  type: string;
  message: string;
  severity: "warning" | "error" | "info";
}

interface BandwidthPoint {
  day: string;
  value: number; // in GB
}

interface ConfigBandwidth {
  configId: string;
  configName: string;
  serverFlag: string;
  upload: number;
  download: number;
}

interface DashboardData {
  stats: DashboardStats;
  serverStats: ServerStats;
  alerts: Alert[];
  bandwidthHistory: BandwidthPoint[];
  configBandwidths: ConfigBandwidth[];
}

// Format bytes to readable string
function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

// Animated number counter
function AnimatedNumber({
  value,
  suffix = "",
  decimals = 0,
  format = false
}: {
  value: number;
  suffix?: string;
  decimals?: number;
  format?: boolean;
}) {
  const [displayValue, setDisplayValue] = useState(0);
  const prevValue = useRef(0);

  useEffect(() => {
    const duration = 1000;
    const startTime = Date.now();
    const startValue = prevValue.current;

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Easing function
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const current = startValue + (value - startValue) * easeOut;

      setDisplayValue(current);

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        prevValue.current = value;
      }
    };

    requestAnimationFrame(animate);
  }, [value]);

  if (format) {
    return <span>{formatBytes(displayValue)}</span>;
  }

  return (
    <span>
      {decimals > 0 ? displayValue.toFixed(decimals) : Math.round(displayValue)}
      {suffix}
    </span>
  );
}

// Line Chart Component for Bandwidth
function BandwidthChart({ data }: { data: BandwidthPoint[] }) {
  const maxValue = Math.max(...data.map((d) => d.value), 0.1);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [animationProgress, setAnimationProgress] = useState(0);

  useEffect(() => {
    const duration = 1500;
    const startTime = Date.now();

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      setAnimationProgress(progress);

      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };

    requestAnimationFrame(animate);
  }, [data]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;
    const padding = { top: 20, right: 20, bottom: 30, left: 10 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    // Draw grid lines
    ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padding.top + (chartHeight * i) / 4;
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(width - padding.right, y);
      ctx.stroke();
    }

    // Calculate points
    const points = data.map((d, i) => ({
      x: padding.left + (chartWidth * i) / (data.length - 1),
      y: padding.top + chartHeight - (d.value / maxValue) * chartHeight * animationProgress,
    }));

    // Draw gradient area
    const gradient = ctx.createLinearGradient(0, padding.top, 0, height - padding.bottom);
    gradient.addColorStop(0, "rgba(16, 185, 129, 0.3)");
    gradient.addColorStop(1, "rgba(16, 185, 129, 0)");

    ctx.beginPath();
    ctx.moveTo(points[0].x, height - padding.bottom);
    points.forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.lineTo(points[points.length - 1].x, height - padding.bottom);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    // Draw line
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);

    // Smooth curve using bezier
    for (let i = 1; i < points.length; i++) {
      const xc = (points[i].x + points[i - 1].x) / 2;
      const yc = (points[i].y + points[i - 1].y) / 2;
      ctx.quadraticCurveTo(points[i - 1].x, points[i - 1].y, xc, yc);
    }
    ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y);

    ctx.strokeStyle = "#10b981";
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();

    // Draw points
    points.forEach((p) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = "#10b981";
      ctx.fill();
      ctx.strokeStyle = "#0d9488";
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    // Draw day labels
    ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
    ctx.font = "11px Inter, sans-serif";
    ctx.textAlign = "center";
    data.forEach((d, i) => {
      const x = padding.left + (chartWidth * i) / (data.length - 1);
      ctx.fillText(d.day, x, height - 8);
    });
  }, [data, maxValue, animationProgress]);

  return (
    <div className="relative w-full h-full">
      <canvas
        ref={canvasRef}
        className="w-full h-full"
        style={{ width: "100%", height: "100%" }}
      />
    </div>
  );
}

// Modern Pie Chart Component for Upload/Download breakdown - Solid Circle
function TrafficPieChart({ upload, download }: { upload: number; download: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [animationProgress, setAnimationProgress] = useState(0);
  const [hoveredSegment, setHoveredSegment] = useState<string | null>(null);

  const total = upload + download;
  const uploadPercent = total > 0 ? (upload / total) * 100 : 50;
  const downloadPercent = total > 0 ? (download / total) * 100 : 50;

  useEffect(() => {
    const duration = 1500;
    const startTime = Date.now();

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easeOutQuart = 1 - Math.pow(1 - progress, 4);
      setAnimationProgress(easeOutQuart);

      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };

    requestAnimationFrame(animate);
  }, [upload, download]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    // Use fixed square size based on container
    const size = Math.min(container.clientWidth, container.clientHeight, 140);

    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    ctx.scale(dpr, dpr);

    const centerX = size / 2;
    const centerY = size / 2;
    const radius = size / 2 - 8;

    // Clear canvas
    ctx.clearRect(0, 0, size, size);

    // Draw segments - solid pie (no inner radius)
    const segments = [
      { value: download, color: "#10b981", darkColor: "#059669", glowColor: "rgba(16, 185, 129, 0.4)", label: "Download" },
      { value: upload, color: "#3b82f6", darkColor: "#2563eb", glowColor: "rgba(59, 130, 246, 0.4)", label: "Upload" },
    ];

    let startAngle = -Math.PI / 2;
    const totalValue = total || 1;

    segments.forEach((segment) => {
      const sliceAngle = (segment.value / totalValue) * 2 * Math.PI * animationProgress;
      const endAngle = startAngle + sliceAngle;
      const isHovered = hoveredSegment === segment.label;

      if (animationProgress > 0 && segment.value > 0) {
        ctx.save();

        // Glow effect
        ctx.shadowColor = segment.glowColor;
        ctx.shadowBlur = isHovered ? 20 : 10;

        // Draw pie slice
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.arc(centerX, centerY, isHovered ? radius + 3 : radius, startAngle, endAngle);
        ctx.closePath();

        // Gradient fill
        const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius);
        gradient.addColorStop(0, segment.color);
        gradient.addColorStop(1, segment.darkColor);
        ctx.fillStyle = gradient;
        ctx.fill();

        // Subtle border
        ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.restore();
      }

      startAngle = endAngle;
    });
  }, [upload, download, total, animationProgress, hoveredSegment]);

  return (
    <div className="relative w-full h-full flex flex-col">
      {/* Chart container - fixed square aspect ratio */}
      <div ref={containerRef} className="flex-1 flex items-center justify-center min-h-[140px]">
        <canvas
          ref={canvasRef}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const x = e.clientX - rect.left - rect.width / 2;
            const y = e.clientY - rect.top - rect.height / 2;
            const angle = Math.atan2(y, x) + Math.PI / 2;
            const normalizedAngle = angle < 0 ? angle + 2 * Math.PI : angle;
            const downloadAngle = (download / (total || 1)) * 2 * Math.PI;
            setHoveredSegment(normalizedAngle < downloadAngle ? "Download" : "Upload");
          }}
          onMouseLeave={() => setHoveredSegment(null)}
        />
      </div>
      {/* Legend */}
      <div className="flex justify-center gap-3 mt-2">
        <div
          className={`flex items-center gap-2 px-2 py-1 rounded-lg transition-all duration-300 ${hoveredSegment === "Download" ? "bg-emerald-500/20 scale-105" : "bg-white/5"}`}
          onMouseEnter={() => setHoveredSegment("Download")}
          onMouseLeave={() => setHoveredSegment(null)}
        >
          <div className="w-2.5 h-2.5 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600" />
          <div>
            <span className="text-[10px] text-gray-400">Download</span>
            <p className="text-xs font-semibold text-emerald-400">{formatBytes(download)}</p>
          </div>
        </div>
        <div
          className={`flex items-center gap-2 px-2 py-1 rounded-lg transition-all duration-300 ${hoveredSegment === "Upload" ? "bg-blue-500/20 scale-105" : "bg-white/5"}`}
          onMouseEnter={() => setHoveredSegment("Upload")}
          onMouseLeave={() => setHoveredSegment(null)}
        >
          <div className="w-2.5 h-2.5 rounded-full bg-gradient-to-br from-blue-400 to-blue-600" />
          <div>
            <span className="text-[10px] text-gray-400">Upload</span>
            <p className="text-xs font-semibold text-blue-400">{formatBytes(upload)}</p>
          </div>
        </div>
      </div>
      {/* Percentage bar */}
      <div className="mt-2 px-1">
        <div className="h-1.5 rounded-full bg-white/10 overflow-hidden flex">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all duration-1000"
            style={{ width: `${downloadPercent * animationProgress}%` }}
          />
          <div
            className="h-full bg-gradient-to-r from-blue-500 to-blue-400 transition-all duration-1000"
            style={{ width: `${uploadPercent * animationProgress}%` }}
          />
        </div>
        <div className="flex justify-between mt-0.5">
          <span className="text-[10px] text-emerald-400">{downloadPercent.toFixed(1)}%</span>
          <span className="text-[10px] text-blue-400">{uploadPercent.toFixed(1)}%</span>
        </div>
      </div>
    </div>
  );
}

export default function DashboardHome({ user, onNavigate }: DashboardHomeProps) {
  const firstName = user.name?.split(" ")[0] || "User";
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [offlineServers, setOfflineServers] = useState<Array<{name: string, flag: string}>>([]);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const fetchData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      // Fetch dashboard stats and server status in parallel
      const [dashboardRes, serversRes] = await Promise.all([
        fetch("/api/dashboard/stats"),
        fetch("/api/servers")
      ]);

      if (dashboardRes.ok) {
        const result = await dashboardRes.json();
        setData(result);
      }

      if (serversRes.ok) {
        const serversData = await serversRes.json();
        const offline = serversData.servers?.filter((s: { status: string; name: string; flag: string }) => s.status === "offline") || [];
        setOfflineServers(offline.map((s: { name: string; flag: string }) => ({ name: s.name, flag: s.flag })));
        // Reset banner dismissed state if servers come back online or new ones go offline
        if (offline.length === 0) {
          setBannerDismissed(false);
        }
      }
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Auto-refresh server status every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      fetchData(true);
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const getAlertIcon = (severity: string) => {
    switch (severity) {
      case "error":
        return <XCircle className="w-4 h-4 text-red-400" />;
      case "warning":
        return <AlertTriangle className="w-4 h-4 text-yellow-400" />;
      default:
        return <Bell className="w-4 h-4 text-blue-400" />;
    }
  };

  const getAlertColor = (severity: string) => {
    switch (severity) {
      case "error":
        return "border-red-500/30 bg-red-500/10";
      case "warning":
        return "border-yellow-500/30 bg-yellow-500/10";
      default:
        return "border-blue-500/30 bg-blue-500/10";
    }
  };

  // Loading skeleton
  if (loading) {
    return (
      <div className="space-y-4 sm:space-y-6 md:space-y-8 animate-pulse">
        <div className="h-32 bg-white/5 rounded-2xl" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 bg-white/5 rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          <div className="lg:col-span-2 h-64 bg-white/5 rounded-xl" />
          <div className="h-64 bg-white/5 rounded-xl" />
        </div>
      </div>
    );
  }

  const stats = [
    {
      label: "Active Configs",
      value: data?.stats.activeConfigs || 0,
      icon: Shield,
      bgColor: "bg-emerald-500/10",
      iconColor: "#10b981",
    },
    {
      label: "Days Remaining",
      value: data?.stats.daysRemaining || 0,
      icon: Clock,
      bgColor: "bg-teal-500/10",
      iconColor: "#14b8a6",
    },
    {
      label: "Total Bandwidth",
      value: data?.stats.totalBandwidth || 0,
      icon: TrendingUp,
      bgColor: "bg-green-500/10",
      iconColor: "#22c55e",
      format: true, // Format as bytes
    },
    {
      label: "Server Access",
      value: data?.stats.serverAccess || 0,
      icon: Server,
      bgColor: "bg-cyan-500/10",
      iconColor: "#06b6d4",
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-6 md:space-y-8">
      {/* Server Down Alert Banner */}
      {offlineServers.length > 0 && !bannerDismissed && (
        <div className="relative overflow-hidden rounded-xl sm:rounded-2xl border border-red-500/30 bg-gradient-to-r from-red-500/10 via-red-500/5 to-orange-500/10 p-4 sm:p-5 animate-fade-in-up">
          {/* Animated background pulse */}
          <div className="absolute inset-0 bg-gradient-to-r from-red-500/5 to-orange-500/5 animate-pulse" />

          <div className="relative flex items-start gap-4">
            <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-red-500/20 flex items-center justify-center">
              <WifiOff className="w-6 h-6 text-red-400" />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <h3 className="font-bold text-red-400 text-sm sm:text-base">⚠️ Server Downtime Alert</h3>
                <span className="px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 text-xs font-medium">
                  {offlineServers.length} Server{offlineServers.length > 1 ? 's' : ''} Down
                </span>
              </div>

              <div className="mb-3">
                <p className="text-gray-300 text-sm mb-2">The following servers are currently offline:</p>
                <div className="flex flex-wrap gap-2">
                  {offlineServers.map((server, idx) => (
                    <span key={idx} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-500/10 border border-red-500/20 text-sm">
                      <span>{server.flag}</span>
                      <span className="text-gray-300">{server.name}</span>
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                <p className="text-sm text-gray-300 mb-2">
                  <span className="font-semibold text-emerald-400">💡 Need backup access?</span> Get your backup server configurations:
                </p>
                <ol className="text-sm text-gray-400 space-y-1 ml-4 list-decimal">
                  <li>Go to <button onClick={() => onNavigate?.("backup-configs")} className="text-emerald-400 hover:text-emerald-300 underline">Backup Configs</button> in the sidebar</li>
                  <li>Download or copy the backup configuration for your server tier</li>
                  <li>Import the backup config into your V2Ray client</li>
                </ol>
              </div>
            </div>

            <button
              onClick={() => setBannerDismissed(true)}
              className="flex-shrink-0 p-1.5 rounded-lg hover:bg-white/10 transition-colors text-gray-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Offers Slider */}
      <div className="animate-fade-in-up" style={{ animationDelay: "0ms" }}>
        <OffersSlider />
      </div>

      {/* Header */}
      <div
        className="relative overflow-hidden rounded-2xl sm:rounded-3xl glass p-4 sm:p-6 md:p-8 animate-fade-in-up"
        style={{ animationDelay: "100ms" }}
      >
        <div className="absolute top-0 right-0 w-32 sm:w-48 md:w-64 h-32 sm:h-48 md:h-64 bg-gradient-to-br from-emerald-500/20 to-transparent rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-24 sm:w-36 md:w-48 h-24 sm:h-36 md:h-48 bg-gradient-to-tr from-teal-500/20 to-transparent rounded-full blur-3xl" />

        <div className="relative flex items-center justify-between">
          <div>
            <h1 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold mb-2">
              Welcome back,{" "}
              <span className="bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">
                {firstName}
              </span>
              ! 👋
            </h1>
            <p className="text-gray-400 text-sm sm:text-base md:text-lg">
              Here&apos;s what&apos;s happening with your DragonForce configs today.
            </p>
          </div>
          <button
            onClick={() => fetchData(true)}
            disabled={refreshing}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-5 h-5 text-gray-400 ${refreshing ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-6">
        {stats.map((stat, index) => (
          <div
            key={index}
            className="glass rounded-xl sm:rounded-2xl p-3 sm:p-4 md:p-6 card-3d hover:glow transition-all duration-300 animate-fade-in-up"
            style={{ animationDelay: `${200 + index * 100}ms` }}
          >
            <div className="flex items-start justify-between mb-2 sm:mb-4">
              <div
                className={`w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 rounded-lg sm:rounded-xl ${stat.bgColor} flex items-center justify-center`}
              >
                <stat.icon
                  className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6"
                  style={{ color: stat.iconColor }}
                />
              </div>
            </div>
            <p className="text-xl sm:text-2xl md:text-3xl font-bold mb-1">
              {"format" in stat && stat.format ? (
                <AnimatedNumber value={stat.value} format />
              ) : (
                <AnimatedNumber value={stat.value} />
              )}
            </p>
            <p className="text-gray-400 text-xs sm:text-sm">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Server Status Banner */}
      {data?.serverStats && (
        <div
          className={`glass rounded-xl sm:rounded-2xl p-4 sm:p-5 animate-fade-in-up ${offlineServers.length > 0 ? 'border border-red-500/20' : ''}`}
          style={{ animationDelay: "600ms" }}
        >
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl ${offlineServers.length > 0 ? 'bg-red-500/10' : 'bg-emerald-500/10'} flex items-center justify-center`}>
                <Activity className={`w-5 h-5 ${offlineServers.length > 0 ? 'text-red-400' : 'text-emerald-400'}`} />
              </div>
              <div>
                <h3 className="font-semibold text-sm sm:text-base">Server Status</h3>
                <p className={`text-xs sm:text-sm ${offlineServers.length > 0 ? 'text-red-400' : 'text-gray-400'}`}>
                  {offlineServers.length > 0 ? `${offlineServers.length} server${offlineServers.length > 1 ? 's' : ''} offline` : 'All systems operational'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4 flex-wrap">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-sm text-gray-300">{data.serverStats.online} Online</span>
              </div>
              {offlineServers.length > 0 && (
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-red-400" />
                  <span className="text-sm text-red-400">{offlineServers.length} Offline</span>
                </div>
              )}
              {data.serverStats.maintenance > 0 && (
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-yellow-400" />
                  <span className="text-sm text-gray-300">{data.serverStats.maintenance} Maintenance</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Alerts Section */}
      {data?.alerts && data.alerts.length > 0 && (
        <div className="space-y-2 animate-fade-in-up" style={{ animationDelay: "700ms" }}>
          {data.alerts.map((alert, index) => (
            <div
              key={index}
              className={`glass rounded-xl p-3 sm:p-4 border ${getAlertColor(alert.severity)} flex items-center gap-3`}
            >
              {getAlertIcon(alert.severity)}
              <p className="text-sm flex-1">{alert.message}</p>
              {(alert.type === "expiring" || alert.type === "expired") && (
                <Link
                  href="/dashboard/packages"
                  className="text-xs text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                >
                  Renew <ChevronRight className="w-3 h-3" />
                </Link>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Bandwidth Chart */}
        <div
          className="lg:col-span-2 glass rounded-xl sm:rounded-2xl p-3 sm:p-6 animate-fade-in-up"
          style={{ animationDelay: "800ms" }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 sm:mb-6">
            <h2 className="text-base sm:text-xl font-semibold flex items-center gap-2">
              <Wifi className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400" />
              <span className="leading-tight">Bandwidth Usage<br className="sm:hidden" /><span className="sm:hidden text-xs text-gray-400"> </span>(Last 7 Days)</span>
            </h2>
            <div className="text-left sm:text-right">
              <p className="text-[10px] sm:text-xs text-gray-400">Total Used</p>
              <p className="text-base sm:text-lg font-bold text-emerald-400">
                {formatBytes(data?.stats.totalBandwidth || 0)}
              </p>
            </div>
          </div>
          <div className="h-40 sm:h-56">
            {data?.bandwidthHistory && data.bandwidthHistory.length > 0 ? (
              <BandwidthChart data={data.bandwidthHistory} />
            ) : (
              <div className="h-full flex items-center justify-center text-gray-500">
                <p>No bandwidth data available</p>
              </div>
            )}
          </div>
        </div>

        {/* Traffic Distribution Pie Chart */}
        <div
          className="glass rounded-xl sm:rounded-2xl p-4 sm:p-6 animate-fade-in-up"
          style={{ animationDelay: "900ms" }}
        >
          <h2 className="text-lg sm:text-xl font-semibold mb-4 flex items-center gap-2">
            <PieChart className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400" />
            Traffic Distribution
          </h2>
          <div className="h-64">
            {data?.configBandwidths ? (
              <TrafficPieChart
                upload={data.configBandwidths.reduce((sum, c) => sum + c.upload, 0)}
                download={data.configBandwidths.reduce((sum, c) => sum + c.download, 0)}
              />
            ) : (
              <div className="h-full flex items-center justify-center text-gray-500">
                <p>No traffic data available</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Config Bandwidth Breakdown */}
      {data?.configBandwidths && data.configBandwidths.length > 0 && (
        <div
          className="glass rounded-xl sm:rounded-2xl p-4 sm:p-6 animate-fade-in-up"
          style={{ animationDelay: "1000ms" }}
        >
          <div className="flex items-center justify-between mb-4 sm:mb-6">
            <h2 className="text-lg sm:text-xl font-semibold flex items-center gap-2">
              <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400" />
              Bandwidth by Config
            </h2>
            <Link
              href="/dashboard/configs"
              className="text-sm text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
            >
              View All <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.configBandwidths.map((config, index) => (
              <div
                key={config.configId}
                className="p-3 sm:p-4 rounded-xl bg-white/5 hover:bg-white/10 transition-colors"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="text-2xl">{config.serverFlag}</div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-xs sm:text-sm truncate">{config.configName}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex items-center gap-1.5 text-xs">
                    <ArrowUpRight className="w-3 h-3 text-blue-400" />
                    <span className="text-gray-400">Up:</span>
                    <span className="text-blue-400 font-medium">{formatBytes(config.upload)}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs">
                    <ArrowDownRight className="w-3 h-3 text-emerald-400" />
                    <span className="text-gray-400">Down:</span>
                    <span className="text-emerald-400 font-medium">{formatBytes(config.download)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CSS for animations */}
      <style jsx global>{`
        @keyframes fade-in-up {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-fade-in-up {
          animation: fade-in-up 0.6s ease-out forwards;
          opacity: 0;
        }
      `}</style>
    </div>
  );
}
