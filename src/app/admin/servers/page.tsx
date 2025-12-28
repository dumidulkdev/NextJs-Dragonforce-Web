"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Plus,
  Pencil,
  Trash2,
  Server,
  Loader2,
  Signal,
  MapPin,
  RefreshCw,
  Cpu,
  HardDrive,
  Clock,
  Activity,
  Wifi,
  WifiOff,
  Zap,
} from "lucide-react";
import toast from "react-hot-toast";

interface ServerHealth {
  isOnline: boolean;
  cpuUsage: number;
  memoryUsage: number;
  diskUsage?: number;
  uptime: string;
  xrayState?: string;
  xrayVersion?: string;
  error?: string;
}

interface ExtendedServer {
  id: string;
  name: string;
  country: string;
  country_code: string;
  flag: string;
  location: string;
  ip_address: string;
  port: number;
  protocol: string;
  status: string;
  load_percentage: number;
  is_premium: boolean;
  server_type?: string;
  panel_domain?: string;
  panel_port?: number;
  panel_base_path?: string;
  panel_username?: string;
  enable_monitoring?: boolean;
  last_health_check?: string;
  health_status?: ServerHealth;
  created_at: string;
}

export default function AdminServersPage() {
  const [servers, setServers] = useState<ExtendedServer[]>([]);
  const [loading, setLoading] = useState(true);
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [checkingServerId, setCheckingServerId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  const fetchServers = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/servers");
      const data = await response.json();
      setServers(data.servers || []);
    } catch {
      toast.error("Failed to fetch servers");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchServers();
  }, [fetchServers]);

  // Auto-refresh health status every 30 seconds for real-time updates
  useEffect(() => {
    const interval = setInterval(() => {
      checkAllServersHealth(true);
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const checkAllServersHealth = async (silent = false) => {
    if (!silent) setCheckingHealth(true);
    if (silent) setIsRefreshing(true);
    try {
      const response = await fetch("/api/admin/servers/health");
      if (response.ok) {
        // Refetch servers to get updated health data
        await fetchServers();
        setLastRefresh(new Date());
        if (!silent) toast.success("Health check completed");
      }
    } catch {
      if (!silent) toast.error("Failed to check server health");
    } finally {
      if (!silent) setCheckingHealth(false);
      setIsRefreshing(false);
    }
  };

  const checkSingleServerHealth = async (serverId: string) => {
    setCheckingServerId(serverId);
    try {
      const response = await fetch("/api/admin/servers/health", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "check", serverId }),
      });

      if (response.ok) {
        await fetchServers();
        toast.success("Server health checked");
      } else {
        const data = await response.json();
        toast.error(data.error || "Health check failed");
      }
    } catch {
      toast.error("Failed to check server health");
    } finally {
      setCheckingServerId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this server?")) return;

    try {
      const response = await fetch(`/api/admin/servers/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) throw new Error("Failed to delete server");

      toast.success("Server deleted successfully");
      setServers(servers.filter((s) => s.id !== id));
    } catch {
      toast.error("Failed to delete server");
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "online":
        return "bg-green-400";
      case "maintenance":
        return "bg-yellow-400";
      case "offline":
        return "bg-red-400";
      default:
        return "bg-gray-400";
    }
  };

  const getLoadColor = (load: number) => {
    if (load < 50) return "text-green-400";
    if (load < 75) return "text-yellow-400";
    return "text-red-400";
  };

  const getLoadBgColor = (load: number) => {
    if (load < 50) return "bg-green-400";
    if (load < 75) return "bg-yellow-400";
    return "bg-red-400";
  };

  const formatLastCheck = (dateString?: string) => {
    if (!dateString) return "Never";
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return date.toLocaleDateString();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
      </div>
    );
  }

  const monitoredServers = servers.filter(s => s.enable_monitoring);
  const onlineMonitored = monitoredServers.filter(s => s.status === "online").length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold">Servers</h1>
          <p className="text-gray-400 text-xs sm:text-sm flex items-center gap-2 flex-wrap">
            <span>Manage VPN servers with health monitoring</span>
            {monitoredServers.length > 0 && (
              <span className="flex items-center gap-1 text-xs text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Auto-refresh every 30s
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={() => checkAllServersHealth()}
            disabled={checkingHealth}
            className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 bg-white/10 hover:bg-white/20 rounded-xl transition-colors disabled:opacity-50 text-sm"
          >
            <RefreshCw className={`w-4 h-4 ${checkingHealth || isRefreshing ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">{isRefreshing ? "Updating..." : "Check All"}</span>
          </button>
          <Link
            href="/admin/servers/new"
            className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-400 rounded-xl text-black font-semibold hover:opacity-90 transition-opacity text-sm"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Add Server</span>
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        <div className="p-3 sm:p-4 bg-white/5 border border-gray-800 rounded-xl">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-green-500/20 flex items-center justify-center flex-shrink-0">
              <Signal className="w-4 h-4 sm:w-5 sm:h-5 text-green-400" />
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-bold">
                {servers.filter((s) => s.status === "online").length}
              </p>
              <p className="text-gray-400 text-xs sm:text-sm">Online</p>
            </div>
          </div>
        </div>
        <div className="p-3 sm:p-4 bg-white/5 border border-gray-800 rounded-xl">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-yellow-500/20 flex items-center justify-center flex-shrink-0">
              <Server className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-400" />
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-bold">
                {servers.filter((s) => s.status === "maintenance").length}
              </p>
              <p className="text-gray-400 text-xs sm:text-sm">Maintenance</p>
            </div>
          </div>
        </div>
        <div className="p-3 sm:p-4 bg-white/5 border border-gray-800 rounded-xl">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-red-500/20 flex items-center justify-center flex-shrink-0">
              <WifiOff className="w-4 h-4 sm:w-5 sm:h-5 text-red-400" />
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-bold">
                {servers.filter((s) => s.status === "offline").length}
              </p>
              <p className="text-gray-400 text-xs sm:text-sm">Offline</p>
            </div>
          </div>
        </div>
        <div className="p-3 sm:p-4 bg-white/5 border border-gray-800 rounded-xl">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
              <Activity className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400" />
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-bold">{onlineMonitored}/{monitoredServers.length}</p>
              <p className="text-gray-400 text-xs sm:text-sm">Monitored</p>
            </div>
          </div>
        </div>
        <div className="p-3 sm:p-4 bg-white/5 border border-gray-800 rounded-xl">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-purple-500/20 flex items-center justify-center flex-shrink-0">
              <Zap className="w-4 h-4 sm:w-5 sm:h-5 text-purple-400" />
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-bold">
                {servers.filter((s) => s.server_type === "torrent").length}
              </p>
              <p className="text-gray-400 text-xs sm:text-sm">Torrent</p>
            </div>
          </div>
        </div>
        <div className="p-3 sm:p-4 bg-white/5 border border-gray-800 rounded-xl col-span-2 sm:col-span-1">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-teal-500/20 flex items-center justify-center flex-shrink-0">
              <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-teal-400" />
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-bold">
                {new Set(servers.map((s) => s.country_code)).size}
              </p>
              <p className="text-gray-400 text-xs sm:text-sm">Locations</p>
            </div>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {servers.length === 0 && (
        <div className="text-center py-12 bg-white/5 border border-gray-800 rounded-2xl">
          <Server className="w-12 h-12 mx-auto text-gray-500 mb-4" />
          <h3 className="text-lg font-semibold mb-2">No Servers</h3>
          <p className="text-gray-400 mb-4">
            Add your first server to get started.
          </p>
          <Link
            href="/admin/servers/new"
            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-500 rounded-xl text-black font-semibold"
          >
            <Plus className="w-4 h-4" />
            Add Server
          </Link>
        </div>
      )}

      {/* Servers Grid */}
      {servers.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {servers.map((server) => {
            const health = server.health_status;
            const isMonitored = server.enable_monitoring;

            return (
              <div
                key={server.id}
                className={`p-3 sm:p-4 bg-white/5 border rounded-xl ${
                  server.status === "offline"
                    ? "border-red-500/30"
                    : server.status === "maintenance"
                    ? "border-yellow-500/30"
                    : "border-gray-800"
                }`}
              >
                <div className="flex items-start justify-between mb-3 gap-2">
                  <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                    <span className="text-xl sm:text-2xl flex-shrink-0">{server.flag}</span>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-sm sm:text-base flex items-center gap-1.5 sm:gap-2 flex-wrap">
                        <span className="truncate">{server.name}</span>
                        {isMonitored && (
                          <span className="px-1 py-0.5 rounded bg-blue-500/20 text-blue-400 text-xs flex-shrink-0">
                            <Activity className="w-3 h-3 inline" />
                          </span>
                        )}
                      </h3>
                      <p className="text-gray-400 text-xs sm:text-sm flex items-center gap-1">
                        <MapPin className="w-3 h-3 flex-shrink-0" />
                        <span className="truncate">{server.location}</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
                    {server.server_type === "torrent" && (
                      <span className="px-1.5 sm:px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-400 text-[10px] sm:text-xs font-medium border border-purple-500/30">
                        Torrent
                      </span>
                    )}
                    {server.is_premium && (
                      <span className="px-1.5 sm:px-2 py-0.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 text-[10px] sm:text-xs font-medium text-black">
                        Premium
                      </span>
                    )}
                    <span
                      className={`w-2 h-2 rounded-full ${getStatusColor(server.status)} ${
                        server.status === "online" ? "animate-pulse" : ""
                      }`}
                    />
                  </div>
                </div>

                {/* Panel Domain */}
                {server.panel_domain && (
                  <div className="mb-3 px-2 py-1 bg-white/5 rounded text-xs text-gray-400 truncate">
                    {server.panel_domain}:{server.panel_port || 2053}
                  </div>
                )}

                {/* Health Metrics */}
                {isMonitored && health && (
                  <div className={`mb-3 p-3 bg-black/30 rounded-lg space-y-2 transition-opacity duration-300 ${isRefreshing ? 'opacity-70' : 'opacity-100'}`}>
                    {/* Live Indicator & XRay Status */}
                    <div className="flex items-center justify-between text-sm pb-2 border-b border-gray-700">
                      <div className="flex items-center gap-2">
                        <span className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-green-500/20 text-green-400 text-xs">
                          <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                          LIVE
                        </span>
                        {health.xrayState && (
                          <span className={`text-xs ${health.xrayState === "running" ? "text-green-400" : "text-red-400"}`}>
                            XRay: {health.xrayState}
                          </span>
                        )}
                      </div>
                      {isRefreshing && checkingServerId !== server.id && (
                        <Loader2 className="w-3 h-3 animate-spin text-gray-400" />
                      )}
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-400 flex items-center gap-1">
                        <Cpu className="w-3 h-3" /> CPU
                      </span>
                      <span className={`${getLoadColor(health.cpuUsage || 0)} transition-all duration-500`}>
                        {(health.cpuUsage || 0).toFixed(1)}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-gray-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${getLoadBgColor(health.cpuUsage || 0)} transition-all duration-500`}
                        style={{ width: `${Math.min(health.cpuUsage || 0, 100)}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-400 flex items-center gap-1">
                        <HardDrive className="w-3 h-3" /> Memory
                      </span>
                      <span className={`${getLoadColor(health.memoryUsage || 0)} transition-all duration-500`}>
                        {(health.memoryUsage || 0).toFixed(1)}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-gray-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${getLoadBgColor(health.memoryUsage || 0)} transition-all duration-500`}
                        style={{ width: `${Math.min(health.memoryUsage || 0, 100)}%` }}
                      />
                    </div>

                    {health.uptime && (
                      <div className="flex items-center justify-between text-sm pt-1">
                        <span className="text-gray-400 flex items-center gap-1">
                          <Clock className="w-3 h-3" /> Uptime
                        </span>
                        <span className="text-emerald-400">{health.uptime}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Status Info */}
                <div className="space-y-2 mb-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Status</span>
                    <span className={`capitalize flex items-center gap-1 ${
                      server.status === "online" ? "text-green-400" :
                      server.status === "offline" ? "text-red-400" : "text-yellow-400"
                    }`}>
                      {server.status === "online" ? <Wifi className="w-3 h-3" /> :
                       server.status === "offline" ? <WifiOff className="w-3 h-3" /> : null}
                      {server.status}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Load</span>
                    <span className={getLoadColor(server.load_percentage)}>
                      {server.load_percentage}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Protocol</span>
                    <span className="uppercase">{server.protocol}</span>
                  </div>
                  {isMonitored && (
                    <div className="flex justify-between">
                      <span className="text-gray-400">Last Check</span>
                      <span className="text-gray-300">
                        {formatLastCheck(server.last_health_check)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  {isMonitored && (
                    <button
                      onClick={() => checkSingleServerHealth(server.id)}
                      disabled={checkingServerId === server.id}
                      className="px-2 sm:px-3 py-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 rounded-lg transition-colors disabled:opacity-50"
                      title="Check health"
                    >
                      <RefreshCw className={`w-4 h-4 ${checkingServerId === server.id ? "animate-spin" : ""}`} />
                    </button>
                  )}
                  <Link
                    href={`/admin/servers/${server.id}`}
                    className="flex-1 px-2 sm:px-3 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-center text-xs sm:text-sm transition-colors flex items-center justify-center gap-1 sm:gap-2"
                  >
                    <Pencil className="w-4 h-4" />
                    <span className="hidden sm:inline">Edit</span>
                  </Link>
                  <button
                    onClick={() => handleDelete(server.id)}
                    className="px-2 sm:px-3 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
