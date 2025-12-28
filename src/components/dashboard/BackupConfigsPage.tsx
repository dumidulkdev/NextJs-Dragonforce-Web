"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import {
  Loader2,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  Database,
  QrCode,
  X,
  AlertCircle,
  AlertTriangle,
  CheckCircle,
  Zap,
  Server,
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

interface BackupConfig {
  id: string;
  name: string;
  isp: string | null;
  config_data: string;
  created_at: string;
}

interface BackupStatus {
  isActive: boolean;
  showConfigs: boolean;
  statusMessage: string;
  statusType: "success" | "warning" | "info";
  reason: string;
  updatedAt: string | null;
}

export default function BackupConfigsPage() {
  const [configs, setConfigs] = useState<BackupConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedConfigs, setExpandedConfigs] = useState<Set<string>>(new Set());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [qrConfig, setQrConfig] = useState<BackupConfig | null>(null);
  const [backupStatus, setBackupStatus] = useState<BackupStatus>({
    isActive: false,
    showConfigs: false,
    statusMessage: "",
    statusType: "info",
    reason: "",
    updatedAt: null,
  });

  useEffect(() => {
    fetchBackupConfigs();
    // Refresh status every 30 seconds
    const interval = setInterval(fetchBackupConfigs, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchBackupConfigs = async () => {
    try {
      const res = await fetch("/api/backup-configs");
      const data = await res.json();
      if (data.configs) {
        setConfigs(data.configs);
      }
      // Update backup status
      setBackupStatus({
        isActive: data.isActive ?? false,
        showConfigs: data.showConfigs ?? false,
        statusMessage: data.statusMessage ?? "",
        statusType: data.statusType ?? "info",
        reason: data.reason ?? "",
        updatedAt: data.updatedAt ?? null,
      });
    } catch (error) {
      console.error("Failed to fetch backup configs:", error);
      toast.error("Failed to load backup configs");
    } finally {
      setLoading(false);
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedConfigs((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const copyConfig = async (config: BackupConfig) => {
    try {
      await navigator.clipboard.writeText(config.config_data);
      setCopiedId(config.id);
      toast.success("Config copied to clipboard!");
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      toast.error("Failed to copy config");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 to-teal-400/20 flex items-center justify-center">
              <Database className="w-5 h-5 text-cyan-400" />
            </div>
            Backup Configs
          </h1>
          <p className="text-gray-400 mt-1">
            Emergency backup configs for service continuity
          </p>
        </div>
        <div className="flex items-center gap-2">
          {backupStatus.isActive ? (
            <span className="px-3 py-1.5 rounded-lg bg-orange-500/20 text-orange-400 text-sm font-medium flex items-center gap-2">
              <Zap className="w-4 h-4" />
              Active
            </span>
          ) : (
            <span className="px-3 py-1.5 rounded-lg bg-gray-500/20 text-gray-400 text-sm font-medium flex items-center gap-2">
              <Server className="w-4 h-4" />
              Standby
            </span>
          )}
        </div>
      </div>

      {/* Status Banner - Dynamic based on server status */}
      <div
        className={`glass rounded-xl p-4 border ${
          backupStatus.isActive
            ? "border-orange-500/50 bg-orange-500/10"
            : "border-emerald-500/50 bg-emerald-500/10"
        }`}
      >
        <div className="flex items-start gap-3">
          {backupStatus.isActive ? (
            <AlertTriangle className="w-6 h-6 text-orange-400 flex-shrink-0 mt-0.5 animate-pulse" />
          ) : (
            <CheckCircle className="w-6 h-6 text-emerald-400 flex-shrink-0 mt-0.5" />
          )}
          <div className="flex-1">
            <h3 className={`font-semibold ${backupStatus.isActive ? "text-orange-400" : "text-emerald-400"}`}>
              {backupStatus.isActive ? "Backup System Active" : "Main Servers Online"}
            </h3>
            <p className={`text-sm mt-1 ${backupStatus.isActive ? "text-orange-200/80" : "text-emerald-200/80"}`}>
              {backupStatus.statusMessage || (
                backupStatus.isActive
                  ? "Main servers are currently experiencing issues. These backup configs are active and ready to use."
                  : "All main servers are online and working properly. Backup configs are on standby."
              )}
            </p>
            {backupStatus.updatedAt && (
              <p className="text-xs text-gray-500 mt-2">
                Last updated: {new Date(backupStatus.updatedAt).toLocaleString()}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Active indicator when backup is on */}
      {backupStatus.isActive && (
        <div className="glass rounded-xl p-4 border border-cyan-500/30 bg-cyan-500/10">
          <div className="flex items-start gap-3">
            <Zap className="w-5 h-5 text-cyan-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm text-gray-300">
                <span className="font-semibold text-cyan-400">How to use:</span> Copy any of the backup configs below and import them into your V2Ray app. These configs will provide uninterrupted service while we resolve the main server issues.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Configs List */}
      {configs.length === 0 ? (
        <div className="glass rounded-2xl p-8 sm:p-12 text-center">
          <div className="w-20 h-20 rounded-full bg-gray-800/50 flex items-center justify-center mx-auto mb-4">
            <Database className="w-10 h-10 text-gray-600" />
          </div>
          <h3 className="text-xl font-semibold mb-2">No Backup Configs</h3>
          <p className="text-gray-400">
            No backup configs are currently available.
          </p>
        </div>
      ) : (
        <div className="glass rounded-xl sm:rounded-2xl overflow-hidden divide-y divide-white/5">
          {configs.map((config) => {
            const expanded = expandedConfigs.has(config.id);
            const ispConfig = config.isp ? ISP_CONFIG[config.isp] : null;

            return (
              <div key={config.id} className="p-3 sm:p-5">
                {/* Config Header */}
                <button
                  onClick={() => toggleExpand(config.id)}
                  className="w-full flex items-center justify-between gap-2 sm:gap-4"
                >
                  <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                    {/* ISP Logo or Default */}
                    {ispConfig ? (
                      <div
                        className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0 bg-white/10 p-1.5"
                        style={{ borderColor: ispConfig.color, borderWidth: 2 }}
                      >
                        <Image
                          src={ispConfig.logo}
                          alt={ispConfig.name}
                          width={32}
                          height={32}
                          className="object-contain"
                        />
                      </div>
                    ) : (
                      <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0 bg-cyan-500/20">
                        <Database className="w-5 h-5 text-cyan-400" />
                      </div>
                    )}
                    <div className="text-left min-w-0 flex-1">
                      <p className="font-medium text-sm sm:text-base truncate">{config.name}</p>
                      <div className="flex items-center gap-1.5 sm:gap-2 text-xs text-gray-400 flex-wrap mt-1">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border whitespace-nowrap bg-cyan-500/20 text-cyan-400 border-cyan-500/30">
                          backup
                        </span>
                        {ispConfig && (
                          <span
                            className="px-2 py-0.5 rounded text-xs font-medium"
                            style={{
                              backgroundColor: `${ispConfig.color}20`,
                              color: ispConfig.color,
                            }}
                          >
                            {ispConfig.name}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
                    {/* Mobile action buttons */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setQrConfig(config);
                      }}
                      className="sm:hidden p-2 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 transition-colors"
                    >
                      <QrCode className="w-4 h-4 text-purple-400" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        copyConfig(config);
                      }}
                      className="sm:hidden p-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 transition-colors"
                    >
                      {copiedId === config.id ? (
                        <Check className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Copy className="w-4 h-4 text-emerald-400" />
                      )}
                    </button>
                    {expanded ? (
                      <ChevronUp className="w-5 h-5 text-gray-400" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-gray-400" />
                    )}
                  </div>
                </button>

                {/* Expanded Content */}
                {expanded && (
                  <div className="mt-4 space-y-4">
                    {/* Config Data */}
                    <div className="p-3 sm:p-4 rounded-lg sm:rounded-xl bg-black/30 border border-white/10">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs text-gray-500 uppercase tracking-wider">
                          Config Data
                        </span>
                        <div className="hidden sm:flex items-center gap-2">
                          <button
                            onClick={() => setQrConfig(config)}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 transition-colors text-sm text-purple-400"
                          >
                            <QrCode className="w-4 h-4" />
                            QR Code
                          </button>
                          <button
                            onClick={() => copyConfig(config)}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 transition-colors text-sm text-emerald-400"
                          >
                            {copiedId === config.id ? (
                              <>
                                <Check className="w-4 h-4" />
                                Copied!
                              </>
                            ) : (
                              <>
                                <Copy className="w-4 h-4" />
                                Copy
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                      <pre className="text-xs sm:text-sm text-gray-300 font-mono break-all whitespace-pre-wrap max-h-32 overflow-auto">
                        {config.config_data}
                      </pre>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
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

            <p className="text-sm text-gray-400 truncate">{qrConfig.name}</p>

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
                onClick={() => copyConfig(qrConfig)}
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
