"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Edit2,
  Eye,
  EyeOff,
  Loader2,
  Save,
  X,
  Database,
  Copy,
  Check,
  ToggleLeft,
  ToggleRight,
  AlertTriangle,
  CheckCircle,
  Zap,
  Server,
  RefreshCw,
} from "lucide-react";
import toast from "react-hot-toast";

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
  is_visible: boolean;
  created_at: string;
  updated_at: string;
}

interface BackupSystemStatus {
  isActive: boolean;
  reason: string;
  updatedAt: string | null;
}

export default function BackupConfigsPage() {
  const [configs, setConfigs] = useState<BackupConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [globalEnabled, setGlobalEnabled] = useState(true);
  const [togglingGlobal, setTogglingGlobal] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingConfig, setEditingConfig] = useState<BackupConfig | null>(null);
  const [saving, setSaving] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [autoStatus, setAutoStatus] = useState<BackupSystemStatus>({
    isActive: false,
    reason: "",
    updatedAt: null,
  });

  // Form fields
  const [name, setName] = useState("");
  const [isp, setIsp] = useState("");
  const [configData, setConfigData] = useState("");

  useEffect(() => {
    fetchConfigs();
    fetchAutoStatus();
  }, []);

  const fetchConfigs = async () => {
    try {
      const res = await fetch("/api/admin/backup-configs");
      const data = await res.json();
      if (data.configs) {
        setConfigs(data.configs);
        setGlobalEnabled(data.globalEnabled ?? true);
      }
    } catch (error) {
      console.error("Failed to fetch backup configs:", error);
      toast.error("Failed to load backup configs");
    } finally {
      setLoading(false);
    }
  };

  const fetchAutoStatus = async () => {
    try {
      const res = await fetch("/api/admin/backup-configs/status");
      const data = await res.json();
      if (data) {
        setAutoStatus({
          isActive: data.isActive ?? false,
          reason: data.reason ?? "",
          updatedAt: data.updatedAt ?? null,
        });
      }
    } catch (error) {
      console.error("Failed to fetch auto status:", error);
    }
  };

  const handleToggleGlobal = async () => {
    setTogglingGlobal(true);
    try {
      const res = await fetch("/api/admin/backup-configs/toggle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: !globalEnabled }),
      });

      if (res.ok) {
        setGlobalEnabled(!globalEnabled);
        toast.success(
          globalEnabled
            ? "All backup configs hidden from users"
            : "Backup configs now visible to users"
        );
      } else {
        toast.error("Failed to toggle visibility");
      }
    } catch (error) {
      console.error("Toggle error:", error);
      toast.error("Failed to toggle visibility");
    } finally {
      setTogglingGlobal(false);
    }
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      toast.error("Please enter a config name");
      return;
    }
    if (!configData.trim()) {
      toast.error("Please paste the config data");
      return;
    }

    setSaving(true);
    try {
      const url = editingConfig
        ? `/api/admin/backup-configs/${editingConfig.id}`
        : "/api/admin/backup-configs";
      const method = editingConfig ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          isp: isp || null,
          config_data: configData.trim(),
        }),
      });

      if (res.ok) {
        toast.success(editingConfig ? "Config updated!" : "Config created!");
        resetForm();
        fetchConfigs();
      } else {
        const data = await res.json();
        toast.error(data.error || "Failed to save config");
      }
    } catch (error) {
      console.error("Save error:", error);
      toast.error("Failed to save config");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (config: BackupConfig) => {
    setEditingConfig(config);
    setName(config.name);
    setIsp(config.isp || "");
    setConfigData(config.config_data);
    setShowForm(true);
  };

  const handleToggleVisibility = async (config: BackupConfig) => {
    try {
      const res = await fetch(`/api/admin/backup-configs/${config.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_visible: !config.is_visible }),
      });

      if (res.ok) {
        setConfigs((prev) =>
          prev.map((c) =>
            c.id === config.id ? { ...c, is_visible: !c.is_visible } : c
          )
        );
        toast.success(
          config.is_visible ? "Config hidden" : "Config now visible"
        );
      } else {
        toast.error("Failed to toggle visibility");
      }
    } catch (error) {
      console.error("Toggle visibility error:", error);
      toast.error("Failed to toggle visibility");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this backup config?")) return;

    try {
      const res = await fetch(`/api/admin/backup-configs/${id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        setConfigs((prev) => prev.filter((c) => c.id !== id));
        toast.success("Config deleted!");
      } else {
        toast.error("Failed to delete config");
      }
    } catch (error) {
      console.error("Delete error:", error);
      toast.error("Failed to delete config");
    }
  };

  const handleCopy = async (config: BackupConfig) => {
    try {
      await navigator.clipboard.writeText(config.config_data);
      setCopiedId(config.id);
      toast.success("Config copied!");
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      toast.error("Failed to copy");
    }
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingConfig(null);
    setName("");
    setIsp("");
    setConfigData("");
  };

  const triggerBackupSystem = async (action: "enable" | "disable") => {
    try {
      const res = await fetch("/api/admin/backup-configs/trigger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });

      const data = await res.json();
      if (res.ok) {
        toast.success(data.message);
        fetchAutoStatus();
      } else {
        toast.error(data.error || "Failed to trigger backup system");
      }
    } catch (error) {
      console.error("Trigger error:", error);
      toast.error("Failed to trigger backup system");
    }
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link
            href="/admin"
            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold">Backup Configs</h1>
            <p className="text-gray-400 text-sm">
              Manage backup V2Ray configs shown to all users
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Global Toggle */}
          <button
            onClick={handleToggleGlobal}
            disabled={togglingGlobal}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-colors ${
              globalEnabled
                ? "bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30"
                : "bg-red-500/20 text-red-400 hover:bg-red-500/30"
            }`}
          >
            {togglingGlobal ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : globalEnabled ? (
              <ToggleRight className="w-5 h-5" />
            ) : (
              <ToggleLeft className="w-5 h-5" />
            )}
            <span className="hidden sm:inline">
              {globalEnabled ? "Enabled" : "Disabled"}
            </span>
          </button>

          {/* Add Button */}
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 rounded-xl transition-colors"
          >
            <Plus className="w-5 h-5" />
            <span className="hidden sm:inline">Add Config</span>
          </button>
        </div>
      </div>

      {/* Global Status Banner */}
      {!globalEnabled && (
        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 flex items-center gap-3">
          <EyeOff className="w-5 h-5 text-yellow-400 flex-shrink-0" />
          <p className="text-yellow-400 text-sm">
            Manual override: All backup configs are currently hidden from users. Toggle the switch above to show them.
          </p>
        </div>
      )}

      {/* Auto System Status Banner */}
      <div
        className={`rounded-xl p-4 border ${
          autoStatus.isActive
            ? "bg-orange-500/10 border-orange-500/30"
            : "bg-emerald-500/10 border-emerald-500/30"
        }`}
      >
        <div className="flex items-start gap-3">
          {autoStatus.isActive ? (
            <AlertTriangle className="w-6 h-6 text-orange-400 flex-shrink-0 animate-pulse" />
          ) : (
            <CheckCircle className="w-6 h-6 text-emerald-400 flex-shrink-0" />
          )}
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <h3 className={`font-semibold ${autoStatus.isActive ? "text-orange-400" : "text-emerald-400"}`}>
                {autoStatus.isActive ? "⚡ Backup System Active (Auto-triggered)" : "✅ All Servers Online"}
              </h3>
              <button
                onClick={() => {
                  fetchAutoStatus();
                  toast.success("Status refreshed");
                }}
                className="p-2 hover:bg-white/10 rounded-lg transition-colors"
              >
                <RefreshCw className="w-4 h-4 text-gray-400" />
              </button>
            </div>
            <p className={`text-sm mt-1 ${autoStatus.isActive ? "text-orange-200/80" : "text-emerald-200/80"}`}>
              {autoStatus.reason || (autoStatus.isActive
                ? "Server(s) offline detected. Backup clients enabled in backup panel."
                : "All main servers are online. Backup system on standby."
              )}
            </p>
            {autoStatus.updatedAt && (
              <p className="text-xs text-gray-500 mt-2">
                Last updated: {new Date(autoStatus.updatedAt).toLocaleString()}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Info about automatic system */}
      <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4">
        <div className="flex items-start gap-3">
          <Zap className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-blue-200/80 flex-1">
            <p className="font-medium text-blue-400 mb-1">Automatic Backup System</p>
            <ul className="list-disc list-inside space-y-1 text-xs">
              <li>When any monitored server goes <span className="text-red-400">offline</span>, backup clients are automatically <span className="text-green-400">enabled</span></li>
              <li>When all servers are back <span className="text-green-400">online</span>, backup clients are automatically <span className="text-red-400">disabled</span></li>
              <li>SMS notifications are sent to admin when server status changes</li>
              <li>Users see status messages on the Backup Configs page</li>
            </ul>
            {/* Manual Trigger Buttons */}
            <div className="mt-4 flex items-center gap-2">
              <span className="text-xs text-gray-400">Manual Override:</span>
              <button
                onClick={() => triggerBackupSystem("enable")}
                className="px-3 py-1.5 text-xs bg-orange-500/20 text-orange-400 hover:bg-orange-500/30 rounded-lg transition-colors"
              >
                Activate Backup
              </button>
              <button
                onClick={() => triggerBackupSystem("disable")}
                className="px-3 py-1.5 text-xs bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 rounded-lg transition-colors"
              >
                Deactivate Backup
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Add/Edit Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="glass rounded-2xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold">
                {editingConfig ? "Edit Backup Config" : "Add Backup Config"}
              </h2>
              <button
                onClick={resetForm}
                className="p-2 hover:bg-white/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Name */}
              <div>
                <label className="block text-sm text-gray-400 mb-2">
                  Config Name <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Backup Server SG-01"
                  className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50"
                />
              </div>

              {/* ISP */}
              <div>
                <label className="block text-sm text-gray-400 mb-2">
                  ISP (Optional)
                </label>
                <select
                  value={isp}
                  onChange={(e) => setIsp(e.target.value)}
                  className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl text-white focus:outline-none focus:border-emerald-500/50"
                >
                  <option value="">Select ISP</option>
                  {Object.entries(ISP_CONFIG).map(([key, config]) => (
                    <option key={key} value={key}>
                      {config.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Config Data */}
              <div>
                <label className="block text-sm text-gray-400 mb-2">
                  Config Data <span className="text-red-400">*</span>
                </label>
                <textarea
                  value={configData}
                  onChange={(e) => setConfigData(e.target.value)}
                  placeholder="Paste your V2Ray/VMess/VLESS config here..."
                  rows={6}
                  className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50 font-mono text-sm resize-none"
                />
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <button
                  onClick={resetForm}
                  className="flex-1 py-3 rounded-xl border border-gray-700 hover:bg-white/5 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={saving}
                  className="flex-1 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Save className="w-5 h-5" />
                  )}
                  {saving ? "Saving..." : "Save Config"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Configs List */}
      {configs.length === 0 ? (
        <div className="glass rounded-2xl p-12 text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-emerald-500/20 flex items-center justify-center">
            <Database className="w-8 h-8 text-emerald-400" />
          </div>
          <h3 className="text-xl font-semibold mb-2">No Backup Configs</h3>
          <p className="text-gray-400 mb-6">
            Add backup configs to provide fallback options for users
          </p>
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-500 hover:bg-emerald-600 rounded-xl transition-colors"
          >
            <Plus className="w-5 h-5" />
            Add First Config
          </button>
        </div>
      ) : (
        <div className="grid gap-4">
          {configs.map((config) => {
            const ispConfig = config.isp ? ISP_CONFIG[config.isp] : null;

            return (
              <div
                key={config.id}
                className={`glass rounded-xl p-4 sm:p-5 ${
                  !config.is_visible ? "opacity-60" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    {/* ISP Logo or Default */}
                    {ispConfig ? (
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 bg-white/10 p-2"
                        style={{
                          borderColor: ispConfig.color,
                          borderWidth: 2,
                        }}
                      >
                        <Image
                          src={ispConfig.logo}
                          alt={ispConfig.name}
                          width={28}
                          height={28}
                          className="object-contain"
                        />
                      </div>
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
                        <Database className="w-5 h-5 text-emerald-400" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold truncate">{config.name}</h3>
                        {!config.is_visible && (
                          <span className="px-2 py-0.5 rounded text-xs bg-gray-500/20 text-gray-400">
                            Hidden
                          </span>
                        )}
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
                      <p className="text-gray-400 text-sm mt-1 font-mono truncate">
                        {config.config_data.substring(0, 50)}...
                      </p>
                      <p className="text-gray-500 text-xs mt-2">
                        Created:{" "}
                        {new Date(config.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button
                      onClick={() => handleCopy(config)}
                      className="p-2 hover:bg-white/10 rounded-lg transition-colors text-gray-400 hover:text-white"
                      title="Copy"
                    >
                      {copiedId === config.id ? (
                        <Check className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      onClick={() => handleToggleVisibility(config)}
                      className="p-2 hover:bg-white/10 rounded-lg transition-colors text-gray-400 hover:text-white"
                      title={config.is_visible ? "Hide" : "Show"}
                    >
                      {config.is_visible ? (
                        <Eye className="w-4 h-4" />
                      ) : (
                        <EyeOff className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      onClick={() => handleEdit(config)}
                      className="p-2 hover:bg-white/10 rounded-lg transition-colors text-gray-400 hover:text-white"
                      title="Edit"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(config.id)}
                      className="p-2 hover:bg-red-500/20 rounded-lg transition-colors text-gray-400 hover:text-red-400"
                      title="Delete"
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
