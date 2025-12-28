"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Server,
  Globe,
  MapPin,
  Shield,
  Crown,
  Loader2,
  Wifi,
  CheckCircle,
  XCircle,
  MonitorCog,
  Trash2,
  RefreshCw,
} from "lucide-react";
import toast from "react-hot-toast";

// Country list with flags
const COUNTRIES = [
  { code: "US", name: "United States", flag: "🇺🇸" },
  { code: "GB", name: "United Kingdom", flag: "🇬🇧" },
  { code: "DE", name: "Germany", flag: "🇩🇪" },
  { code: "FR", name: "France", flag: "🇫🇷" },
  { code: "NL", name: "Netherlands", flag: "🇳🇱" },
  { code: "SG", name: "Singapore", flag: "🇸🇬" },
  { code: "JP", name: "Japan", flag: "🇯🇵" },
  { code: "KR", name: "South Korea", flag: "🇰🇷" },
  { code: "AU", name: "Australia", flag: "🇦🇺" },
  { code: "CA", name: "Canada", flag: "🇨🇦" },
  { code: "IN", name: "India", flag: "🇮🇳" },
  { code: "BR", name: "Brazil", flag: "🇧🇷" },
  { code: "RU", name: "Russia", flag: "🇷🇺" },
  { code: "HK", name: "Hong Kong", flag: "🇭🇰" },
  { code: "TW", name: "Taiwan", flag: "🇹🇼" },
  { code: "AE", name: "UAE", flag: "🇦🇪" },
  { code: "CH", name: "Switzerland", flag: "🇨🇭" },
  { code: "SE", name: "Sweden", flag: "🇸🇪" },
  { code: "FI", name: "Finland", flag: "🇫🇮" },
  { code: "PL", name: "Poland", flag: "🇵🇱" },
  { code: "IT", name: "Italy", flag: "🇮🇹" },
  { code: "ES", name: "Spain", flag: "🇪🇸" },
  { code: "TR", name: "Turkey", flag: "🇹🇷" },
  { code: "LK", name: "Sri Lanka", flag: "🇱🇰" },
];

interface FormData {
  name: string;
  country_code: string;
  location: string;
  ip_address: string;
  port: string;
  protocol: string;
  status: string;
  is_premium: boolean;
  server_tier: "lowend" | "highend" | "torrent";
  server_type: "regular" | "torrent";
  // 3X-UI Panel Credentials
  panel_domain: string;
  panel_port: string;
  panel_base_path: string;
  panel_username: string;
  panel_password: string;
  panel_use_https: boolean;
  enable_monitoring: boolean;
}

interface HealthStatus {
  cpuUsage?: number;
  memoryUsage?: number;
  diskUsage?: number;
  uptime?: string;
  isOnline?: boolean;
  xrayState?: string;
  xrayVersion?: string;
  tcpConnections?: number;
  udpConnections?: number;
  publicIP?: { ipv4?: string; ipv6?: string };
}

export default function EditServerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [testingConnection, setTestingConnection] = useState(false);
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<"success" | "error" | null>(null);
  const [healthStatus, setHealthStatus] = useState<HealthStatus | null>(null);
  const [lastHealthCheck, setLastHealthCheck] = useState<string | null>(null);

  const [formData, setFormData] = useState<FormData>({
    name: "",
    country_code: "",
    location: "",
    ip_address: "",
    port: "",
    protocol: "vmess",
    status: "online",
    is_premium: false,
    server_tier: "lowend",
    server_type: "regular",
    // 3X-UI Panel
    panel_domain: "",
    panel_port: "2053",
    panel_base_path: "",
    panel_username: "",
    panel_password: "",
    panel_use_https: true,
    enable_monitoring: true,
  });

  useEffect(() => {
    fetchServer();
  }, [id]);

  const fetchServer = async () => {
    try {
      const response = await fetch(`/api/admin/servers/${id}`);
      if (!response.ok) throw new Error("Server not found");

      const data = await response.json();
      const server = data.server;

      setFormData({
        name: server.name || "",
        country_code: server.country_code || "",
        location: server.location || "",
        ip_address: server.ip_address || "",
        port: server.port?.toString() || "",
        protocol: server.protocol || "vmess",
        status: server.status || "online",
        is_premium: server.is_premium || false,
        server_tier: server.server_tier || "lowend",
        server_type: server.server_type || "regular",
        // 3X-UI Panel
        panel_domain: server.panel_domain || "",
        panel_port: server.panel_port?.toString() || "2053",
        panel_base_path: server.panel_base_path || "",
        panel_username: server.panel_username || "",
        panel_password: server.panel_password || "",
        panel_use_https: server.panel_use_https ?? true,
        enable_monitoring: server.enable_monitoring ?? true,
      });

      if (server.health_status) {
        setHealthStatus(server.health_status);
      }
      if (server.last_health_check) {
        setLastHealthCheck(server.last_health_check);
      }
      if (server.panel_domain && server.panel_username) {
        setConnectionStatus("success");
      }
    } catch {
      toast.error("Failed to load server");
      router.push("/admin/servers");
    } finally {
      setLoading(false);
    }
  };

  const selectedCountry = COUNTRIES.find((c) => c.code === formData.country_code);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;

    // When server_type changes to torrent, auto-set tier to torrent and disable premium
    if (name === "server_type" && value === "torrent") {
      setFormData((prev) => ({
        ...prev,
        server_type: "torrent",
        server_tier: "torrent",
        is_premium: false,
      }));
      return;
    }

    // When server_type changes to regular, reset tier to lowend
    if (name === "server_type" && value === "regular") {
      setFormData((prev) => ({
        ...prev,
        server_type: "regular",
        server_tier: "lowend",
      }));
      return;
    }

    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));

    // Reset connection status when panel credentials change
    if (name.startsWith("panel_") && name !== "panel_base_path") {
      setConnectionStatus(null);
    }
  };

  const testPanelConnection = async () => {
    if (!formData.panel_domain || !formData.panel_username || !formData.panel_password) {
      toast.error("Please fill in panel domain, username and password");
      return;
    }

    setTestingConnection(true);
    setConnectionStatus(null);

    try {
      const response = await fetch("/api/admin/servers/health", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "test",
          credentials: {
            domain: formData.panel_domain,
            port: parseInt(formData.panel_port) || 2053,
            basePath: formData.panel_base_path,
            username: formData.panel_username,
            password: formData.panel_password,
            useHttps: formData.panel_use_https,
          },
        }),
      });

      const data = await response.json();

      if (data.success) {
        setConnectionStatus("success");
        toast.success("Panel connection successful!");

        // Auto-fill IP from public IP if available and empty
        if (data.serverInfo?.publicIP?.ipv4 && !formData.ip_address) {
          setFormData((prev) => ({
            ...prev,
            ip_address: data.serverInfo.publicIP.ipv4,
          }));
        }
      } else {
        setConnectionStatus("error");
        toast.error(data.message || "Connection failed");
      }
    } catch {
      setConnectionStatus("error");
      toast.error("Failed to test connection");
    } finally {
      setTestingConnection(false);
    }
  };

  const checkServerHealth = async () => {
    setCheckingHealth(true);

    try {
      const response = await fetch("/api/admin/servers/health", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "check",
          serverId: id,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setHealthStatus({
          cpuUsage: data.cpuUsage,
          memoryUsage: data.memoryUsage,
          diskUsage: data.diskUsage,
          uptime: data.uptime,
          isOnline: data.isOnline,
          xrayState: data.xrayState,
          xrayVersion: data.xrayVersion,
        });
        setFormData((prev) => ({
          ...prev,
          status: data.status,
        }));
        setLastHealthCheck(new Date().toISOString());
        toast.success("Health check completed");
      } else {
        toast.error(data.message || "Health check failed");
      }
    } catch {
      toast.error("Failed to check server health");
    } finally {
      setCheckingHealth(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name || !formData.country_code || !formData.location) {
      toast.error("Please fill in all required fields");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(`/api/admin/servers/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          flag: selectedCountry?.flag,
          port: formData.port ? parseInt(formData.port) : null,
          panel_port: parseInt(formData.panel_port) || 2053,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to update server");
      }

      toast.success("Server updated successfully");
      router.push("/admin/servers");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update server");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this server? This action cannot be undone.")) {
      return;
    }

    setDeleting(true);

    try {
      const response = await fetch(`/api/admin/servers/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) throw new Error("Failed to delete server");

      toast.success("Server deleted successfully");
      router.push("/admin/servers");
    } catch {
      toast.error("Failed to delete server");
    } finally {
      setDeleting(false);
    }
  };

  const formatLastCheck = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString();
  };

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
            href="/admin/servers"
            className="p-2 bg-white/5 hover:bg-white/10 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold">Edit Server</h1>
            <p className="text-gray-400 text-sm">{formData.name}</p>
          </div>
        </div>
        <button
          onClick={handleDelete}
          disabled={deleting}
          className="flex items-center gap-2 px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-xl transition-colors disabled:opacity-50"
        >
          {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
          Delete
        </button>
      </div>

      {/* Health Status Card */}
      {healthStatus && (
        <div className="p-6 bg-white/5 border border-gray-800 rounded-2xl mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Shield className="w-5 h-5 text-emerald-400" />
              Current Health Status
            </h2>
            <button
              onClick={checkServerHealth}
              disabled={checkingHealth}
              className="flex items-center gap-2 px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-sm transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${checkingHealth ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-3 bg-black/30 rounded-xl">
              <p className="text-xs text-gray-400 mb-1">XRay Status</p>
              <p className={`font-semibold ${healthStatus.xrayState === "running" ? "text-green-400" : "text-red-400"}`}>
                {healthStatus.xrayState || "Unknown"}
              </p>
            </div>
            <div className="p-3 bg-black/30 rounded-xl">
              <p className="text-xs text-gray-400 mb-1">CPU Usage</p>
              <p className="font-semibold">{healthStatus.cpuUsage ?? 0}%</p>
            </div>
            <div className="p-3 bg-black/30 rounded-xl">
              <p className="text-xs text-gray-400 mb-1">Memory Usage</p>
              <p className="font-semibold">{healthStatus.memoryUsage ?? 0}%</p>
            </div>
            <div className="p-3 bg-black/30 rounded-xl">
              <p className="text-xs text-gray-400 mb-1">Uptime</p>
              <p className="font-semibold">{healthStatus.uptime || "N/A"}</p>
            </div>
          </div>

          {lastHealthCheck && (
            <p className="text-xs text-gray-500 mt-3">
              Last checked: {formatLastCheck(lastHealthCheck)}
            </p>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <div className="p-6 bg-white/5 border border-gray-800 rounded-2xl space-y-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Server className="w-5 h-5 text-emerald-400" />
            Server Information
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">
                Server Name <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g., Singapore Premium 01"
                className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-emerald-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">
                Country <span className="text-red-400">*</span>
              </label>
              <select
                name="country_code"
                value={formData.country_code}
                onChange={handleChange}
                className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-emerald-500"
                required
              >
                <option value="">Select country</option>
                {COUNTRIES.map((country) => (
                  <option key={country.code} value={country.code}>
                    {country.flag} {country.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">
                Location <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                <input
                  type="text"
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  placeholder="e.g., Singapore City"
                  className="w-full pl-10 pr-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">Protocol</label>
              <select
                name="protocol"
                value={formData.protocol}
                onChange={handleChange}
                className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-emerald-500"
              >
                <option value="vmess">VMess</option>
                <option value="vless">VLESS</option>
                <option value="trojan">Trojan</option>
                <option value="shadowsocks">Shadowsocks</option>
              </select>
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">IP Address</label>
              <div className="relative">
                <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                <input
                  type="text"
                  name="ip_address"
                  value={formData.ip_address}
                  onChange={handleChange}
                  placeholder="Server IP address"
                  className="w-full pl-10 pr-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">VPN Port</label>
              <input
                type="number"
                name="port"
                value={formData.port}
                onChange={handleChange}
                placeholder="e.g., 443"
                className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-4 pt-2">
            {/* Server Type Selection - FIRST so it controls others */}
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-400">Server Type:</span>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="server_type"
                  value="regular"
                  checked={formData.server_type === "regular"}
                  onChange={handleChange}
                  className="w-4 h-4 text-emerald-500 focus:ring-emerald-500"
                />
                <span className="text-sm text-blue-400">Regular</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="server_type"
                  value="torrent"
                  checked={formData.server_type === "torrent"}
                  onChange={handleChange}
                  className="w-4 h-4 text-emerald-500 focus:ring-emerald-500"
                />
                <span className="text-sm text-orange-400">Torrent (Rs. 3,500)</span>
              </label>
            </div>

            {/* Premium Checkbox - Disabled for torrent */}
            <label className={`flex items-center gap-2 ml-4 pl-4 border-l border-gray-700 ${formData.server_type === "torrent" ? "opacity-40 cursor-not-allowed" : "cursor-pointer"}`}>
              <input
                type="checkbox"
                name="is_premium"
                checked={formData.is_premium}
                onChange={handleChange}
                disabled={formData.server_type === "torrent"}
                className="w-4 h-4 rounded border-gray-600 text-emerald-500 focus:ring-emerald-500 disabled:opacity-50"
              />
              <Crown className="w-4 h-4 text-yellow-400" />
              <span className="text-sm">Premium Server</span>
            </label>

            {/* Server Tier Selection - Disabled for torrent */}
            <div className={`flex items-center gap-4 ml-4 pl-4 border-l border-gray-700 ${formData.server_type === "torrent" ? "opacity-40" : ""}`}>
              <span className="text-sm text-gray-400">Server Tier:</span>
              <label className={`flex items-center gap-2 ${formData.server_type === "torrent" ? "cursor-not-allowed" : "cursor-pointer"}`}>
                <input
                  type="radio"
                  name="server_tier"
                  value="lowend"
                  checked={formData.server_tier === "lowend"}
                  onChange={handleChange}
                  disabled={formData.server_type === "torrent"}
                  className="w-4 h-4 text-emerald-500 focus:ring-emerald-500 disabled:opacity-50"
                />
                <span className="text-sm text-green-400">Low-End (Free)</span>
              </label>
              <label className={`flex items-center gap-2 ${formData.server_type === "torrent" ? "cursor-not-allowed" : "cursor-pointer"}`}>
                <input
                  type="radio"
                  name="server_tier"
                  value="highend"
                  checked={formData.server_tier === "highend"}
                  onChange={handleChange}
                  disabled={formData.server_type === "torrent"}
                  className="w-4 h-4 text-emerald-500 focus:ring-emerald-500 disabled:opacity-50"
                />
                <span className="text-sm text-yellow-400">High-End (+3000 LKR)</span>
              </label>
            </div>
          </div>
        </div>

        {/* 3X-UI Panel Credentials */}
        <div className="p-6 bg-white/5 border border-gray-800 rounded-2xl space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <MonitorCog className="w-5 h-5 text-blue-400" />
              3X-UI Panel Connection
            </h2>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                name="enable_monitoring"
                checked={formData.enable_monitoring}
                onChange={handleChange}
                className="w-4 h-4 rounded border-gray-600 text-emerald-500 focus:ring-emerald-500"
              />
              <span className="text-sm">Enable Monitoring</span>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm text-gray-400 mb-1">
                Panel Domain / IP
              </label>
              <input
                type="text"
                name="panel_domain"
                value={formData.panel_domain}
                onChange={handleChange}
                placeholder="e.g., panel.example.com or 192.168.1.1"
                className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">Panel Port</label>
              <input
                type="number"
                name="panel_port"
                value={formData.panel_port}
                onChange={handleChange}
                placeholder="2053"
                className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">Web Base Path</label>
              <input
                type="text"
                name="panel_base_path"
                value={formData.panel_base_path}
                onChange={handleChange}
                placeholder="e.g., /randompath (optional)"
                className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">Username</label>
              <input
                type="text"
                name="panel_username"
                value={formData.panel_username}
                onChange={handleChange}
                placeholder="Panel username"
                className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">Password</label>
              <input
                type="password"
                name="panel_password"
                value={formData.panel_password}
                onChange={handleChange}
                placeholder="Panel password"
                className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="md:col-span-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  name="panel_use_https"
                  checked={formData.panel_use_https}
                  onChange={handleChange}
                  className="w-4 h-4 rounded border-gray-600 text-emerald-500 focus:ring-emerald-500"
                />
                <span className="text-sm">Use HTTPS</span>
                <span className="text-xs text-gray-500">(Recommended for secure panels)</span>
              </label>
            </div>
          </div>

          {/* Test Connection Button */}
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={testPanelConnection}
              disabled={testingConnection || !formData.panel_domain || !formData.panel_username || !formData.panel_password}
              className="flex items-center gap-2 px-4 py-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {testingConnection ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Wifi className="w-4 h-4" />
              )}
              Test Connection
            </button>

            {connectionStatus === "success" && (
              <span className="flex items-center gap-1 text-green-400 text-sm">
                <CheckCircle className="w-4 h-4" />
                Connected
              </span>
            )}
            {connectionStatus === "error" && (
              <span className="flex items-center gap-1 text-red-400 text-sm">
                <XCircle className="w-4 h-4" />
                Failed
              </span>
            )}
          </div>
        </div>

        {/* Status */}
        <div className="p-6 bg-white/5 border border-gray-800 rounded-2xl space-y-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Shield className="w-5 h-5 text-purple-400" />
            Status
          </h2>

          <div>
            <label className="block text-sm text-gray-400 mb-1">Server Status</label>
            <select
              name="status"
              value={formData.status}
              onChange={handleChange}
              className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-emerald-500"
            >
              <option value="online">🟢 Online</option>
              <option value="maintenance">🟡 Maintenance</option>
              <option value="offline">🔴 Offline</option>
            </select>
            <p className="text-xs text-gray-500 mt-1">
              Status is auto-updated when monitoring is enabled
            </p>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex gap-4">
          <Link
            href="/admin/servers"
            className="flex-1 px-6 py-3 bg-white/10 hover:bg-white/20 rounded-xl text-center transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-400 rounded-xl text-black font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {saving ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Server className="w-5 h-5" />
                Save Changes
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
