"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Signal,
  MapPin,
  Wifi,
  WifiOff,
  Loader2,
  Server,
  Cpu,
  HardDrive,
  Clock,
  Activity,
  RefreshCw,
} from "lucide-react";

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
  panel_domain?: string;
  panel_port?: number;
  enable_monitoring?: boolean;
  last_health_check?: string;
  health_status?: ServerHealth;
}

interface ServerStats {
  online: number;
  offline: number;
  maintenance: number;
  locations: number;
  avgLoad: number;
}

export default function ServersPage() {
  const [servers, setServers] = useState<ExtendedServer[]>([]);
  const [stats, setStats] = useState<ServerStats>({
    online: 0,
    offline: 0,
    maintenance: 0,
    locations: 0,
    avgLoad: 0,
  });
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchServers = useCallback(async (silent = false) => {
    if (silent) setIsRefreshing(true);
    try {
      const response = await fetch("/api/servers");
      const data = await response.json();
      setServers(data.servers || []);
      setStats(
        data.stats || { online: 0, offline: 0, maintenance: 0, locations: 0, avgLoad: 0 }
      );
    } catch (error) {
      console.error("Failed to fetch servers:", error);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchServers();
  }, [fetchServers]);

  // Auto-refresh every 30 seconds for real-time updates
  useEffect(() => {
    const interval = setInterval(() => {
      fetchServers(true);
    }, 30000);

    return () => clearInterval(interval);
  }, [fetchServers]);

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

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
      </div>
    );
  }

  if (servers.length === 0) {
    return (
      <div className="space-y-4 sm:space-y-6 md:space-y-8">
        <div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold mb-2">
            Servers
          </h1>
          <p className="text-gray-400 text-sm sm:text-base">
            Choose from our global network of high-speed servers
          </p>
        </div>
        <div className="text-center py-12">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-emerald-500/20 flex items-center justify-center">
            <Server className="w-8 h-8 text-emerald-400" />
          </div>
          <h3 className="text-xl font-semibold mb-2">No Servers Available</h3>
          <p className="text-gray-400">Check back later for server access!</p>
        </div>
      </div>
    );
  }

  const monitoredServers = servers.filter((s) => s.enable_monitoring);

  return (
    <div className="space-y-4 sm:space-y-6 md:space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold mb-1 sm:mb-2">
            Servers
          </h1>
          <p className="text-gray-400 text-xs sm:text-sm flex items-center gap-2 flex-wrap">
            <span>Choose from our global network</span>
            {monitoredServers.length > 0 && (
              <span className="flex items-center gap-1 text-xs text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live
              </span>
            )}
          </p>
        </div>
        <button
          onClick={() => fetchServers(true)}
          disabled={isRefreshing}
          className="p-2 bg-white/10 hover:bg-white/20 rounded-xl transition-colors disabled:opacity-50 flex-shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* Server Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        <div className="glass rounded-xl p-3 sm:p-4 flex items-center gap-2 sm:gap-3">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
            <Signal className="w-4 h-4 sm:w-5 sm:h-5 text-green-400" />
          </div>
          <div>
            <p className="text-xl sm:text-2xl font-bold">{stats.online}</p>
            <p className="text-gray-400 text-xs sm:text-sm">Online</p>
          </div>
        </div>
        <div className="glass rounded-xl p-3 sm:p-4 flex items-center gap-2 sm:gap-3">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-red-500/20 flex items-center justify-center">
            <WifiOff className="w-4 h-4 sm:w-5 sm:h-5 text-red-400" />
          </div>
          <div>
            <p className="text-xl sm:text-2xl font-bold">{stats.offline}</p>
            <p className="text-gray-400 text-xs sm:text-sm">Offline</p>
          </div>
        </div>
        <div className="glass rounded-xl p-3 sm:p-4 flex items-center gap-2 sm:gap-3">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-yellow-500/20 flex items-center justify-center">
            <Wifi className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-400" />
          </div>
          <div>
            <p className="text-xl sm:text-2xl font-bold">{stats.maintenance}</p>
            <p className="text-gray-400 text-xs sm:text-sm">Maintenance</p>
          </div>
        </div>
        <div className="glass rounded-xl p-3 sm:p-4 flex items-center gap-2 sm:gap-3">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
            <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400" />
          </div>
          <div>
            <p className="text-xl sm:text-2xl font-bold">{stats.locations}</p>
            <p className="text-gray-400 text-xs sm:text-sm">Locations</p>
          </div>
        </div>
        <div className="glass rounded-xl p-3 sm:p-4 flex items-center gap-2 sm:gap-3">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-teal-500/20 flex items-center justify-center">
            <Activity className="w-4 h-4 sm:w-5 sm:h-5 text-teal-400" />
          </div>
          <div>
            <p className="text-xl sm:text-2xl font-bold">{stats.avgLoad}%</p>
            <p className="text-gray-400 text-xs sm:text-sm">Avg Load</p>
          </div>
        </div>
      </div>

      {/* Servers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
        {servers.map((server) => {
          const health = server.health_status;
          const isMonitored = server.enable_monitoring;

          return (
            <div
              key={server.id}
              className={`p-3 sm:p-4 bg-white/5 border rounded-xl sm:rounded-2xl transition-all ${
                server.status === "offline"
                  ? "border-red-500/30"
                  : server.status === "maintenance"
                  ? "border-yellow-500/30"
                  : "border-gray-800"
              }`}
            >
              {/* Header */}
              <div className="flex items-start justify-between mb-3 gap-2">
                <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                  <span className="text-xl sm:text-2xl md:text-3xl flex-shrink-0">{server.flag}</span>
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
                <div
                  className={`mb-3 p-3 bg-black/30 rounded-lg space-y-2 transition-opacity duration-300 ${
                    isRefreshing ? "opacity-70" : "opacity-100"
                  }`}
                >
                  {/* Live Indicator & XRay Status */}
                  <div className="flex items-center justify-between text-sm pb-2 border-b border-gray-700">
                    <div className="flex items-center gap-2">
                      <span className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-green-500/20 text-green-400 text-xs">
                        <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                        LIVE
                      </span>
                      {health.xrayState && (
                        <span
                          className={`text-xs ${
                            health.xrayState === "running"
                              ? "text-green-400"
                              : "text-red-400"
                          }`}
                        >
                          XRay: {health.xrayState}
                        </span>
                      )}
                    </div>
                    {isRefreshing && (
                      <Loader2 className="w-3 h-3 animate-spin text-gray-400" />
                    )}
                  </div>

                  {/* CPU */}
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400 flex items-center gap-1">
                      <Cpu className="w-3 h-3" /> CPU
                    </span>
                    <span
                      className={`${getLoadColor(
                        health.cpuUsage || 0
                      )} transition-all duration-500`}
                    >
                      {(health.cpuUsage || 0).toFixed(1)}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${getLoadBgColor(
                        health.cpuUsage || 0
                      )} transition-all duration-500`}
                      style={{ width: `${Math.min(health.cpuUsage || 0, 100)}%` }}
                    />
                  </div>

                  {/* Memory */}
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400 flex items-center gap-1">
                      <HardDrive className="w-3 h-3" /> Memory
                    </span>
                    <span
                      className={`${getLoadColor(
                        health.memoryUsage || 0
                      )} transition-all duration-500`}
                    >
                      {(health.memoryUsage || 0).toFixed(1)}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${getLoadBgColor(
                        health.memoryUsage || 0
                      )} transition-all duration-500`}
                      style={{
                        width: `${Math.min(health.memoryUsage || 0, 100)}%`,
                      }}
                    />
                  </div>

                  {/* Uptime */}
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
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-400">Status</span>
                  <span
                    className={`capitalize flex items-center gap-1 ${
                      server.status === "online"
                        ? "text-green-400"
                        : server.status === "offline"
                        ? "text-red-400"
                        : "text-yellow-400"
                    }`}
                  >
                    {server.status === "online" ? (
                      <Wifi className="w-3 h-3" />
                    ) : server.status === "offline" ? (
                      <WifiOff className="w-3 h-3" />
                    ) : null}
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
                  <span className="uppercase text-gray-300">{server.protocol}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
}
