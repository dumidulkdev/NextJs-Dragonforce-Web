"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Server,
  Shield,
  Plus,
  Trash2,
  Save,
  Loader2,
  Eye,
  EyeOff,
  CheckCircle,
  XCircle,
  Bell,
  Key,
  Globe,
  RefreshCw,
} from "lucide-react";
import toast from "react-hot-toast";

interface ClientUuid {
  uuid: string;
  name: string;
  enabled: boolean;
}

interface BackupServerConfig {
  panel: {
    domain: string;
    port: number;
    basePath: string;
    username: string;
    password: string;
    useHttps: boolean;
  };
  clientUuids: ClientUuid[];
  notifications: {
    adminPhone: string;
    enableSms: boolean;
  };
}

const DEFAULT_CONFIG: BackupServerConfig = {
  panel: {
    domain: "",
    port: 2222,
    basePath: "",
    username: "",
    password: "",
    useHttps: true,
  },
  clientUuids: [],
  notifications: {
    adminPhone: "",
    enableSms: true,
  },
};

export default function BackupServerPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [config, setConfig] = useState<BackupServerConfig>(DEFAULT_CONFIG);
  const [testResult, setTestResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  // New UUID form
  const [newUuid, setNewUuid] = useState("");
  const [newUuidName, setNewUuidName] = useState("");

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const res = await fetch("/api/admin/backup-server");
      if (res.ok) {
        const data = await res.json();
        setConfig(data);
      } else if (res.status === 401) {
        router.push("/login");
      }
    } catch (error) {
      console.error("Failed to fetch config:", error);
      toast.error("Failed to load configuration");
    } finally {
      setLoading(false);
    }
  };

  const saveConfig = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/backup-server", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });

      if (res.ok) {
        toast.success("Configuration saved successfully");
      } else {
        const data = await res.json();
        toast.error(data.error || "Failed to save configuration");
      }
    } catch (error) {
      console.error("Save error:", error);
      toast.error("Failed to save configuration");
    } finally {
      setSaving(false);
    }
  };

  const testConnection = async () => {
    if (!config.panel.domain || !config.panel.username || !config.panel.password) {
      toast.error("Please fill in panel domain, username, and password");
      return;
    }

    setTesting(true);
    setTestResult(null);

    try {
      const res = await fetch("/api/admin/backup-server/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config.panel),
      });

      const data = await res.json();
      setTestResult({
        success: data.success,
        message: data.message || (data.success ? "Connection successful!" : "Connection failed"),
      });

      if (data.success) {
        toast.success("Connection test passed!");
      } else {
        toast.error(data.message || "Connection test failed");
      }
    } catch (error) {
      console.error("Test error:", error);
      setTestResult({
        success: false,
        message: "Failed to test connection",
      });
      toast.error("Failed to test connection");
    } finally {
      setTesting(false);
    }
  };

  const addUuid = () => {
    if (!newUuid.trim()) {
      toast.error("Please enter a UUID");
      return;
    }

    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(newUuid.trim())) {
      toast.error("Invalid UUID format");
      return;
    }

    // Check for duplicate
    if (config.clientUuids.some((c) => c.uuid === newUuid.trim())) {
      toast.error("This UUID already exists");
      return;
    }

    setConfig((prev) => ({
      ...prev,
      clientUuids: [
        ...prev.clientUuids,
        {
          uuid: newUuid.trim(),
          name: newUuidName.trim() || `Client ${prev.clientUuids.length + 1}`,
          enabled: true,
        },
      ],
    }));

    setNewUuid("");
    setNewUuidName("");
    toast.success("UUID added");
  };

  const removeUuid = (uuid: string) => {
    setConfig((prev) => ({
      ...prev,
      clientUuids: prev.clientUuids.filter((c) => c.uuid !== uuid),
    }));
    toast.success("UUID removed");
  };

  const toggleUuid = (uuid: string) => {
    setConfig((prev) => ({
      ...prev,
      clientUuids: prev.clientUuids.map((c) =>
        c.uuid === uuid ? { ...c, enabled: !c.enabled } : c
      ),
    }));
  };

  const updateUuidName = (uuid: string, name: string) => {
    setConfig((prev) => ({
      ...prev,
      clientUuids: prev.clientUuids.map((c) =>
        c.uuid === uuid ? { ...c, name } : c
      ),
    }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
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
            <h1 className="text-2xl font-bold">Backup Server Settings</h1>
            <p className="text-gray-400 text-sm">
              Configure backup panel connection and client UUIDs
            </p>
          </div>
        </div>

        <button
          onClick={saveConfig}
          disabled={saving}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 rounded-xl transition-colors disabled:opacity-50"
        >
          {saving ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <Save className="w-5 h-5" />
          )}
          <span>Save Configuration</span>
        </button>
      </div>

      {/* Panel Configuration */}
      <div className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-blue-500/20 rounded-lg">
            <Server className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <h2 className="text-lg font-semibold">Panel Connection</h2>
            <p className="text-gray-400 text-sm">
              3x-ui panel credentials for backup server
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {/* Domain */}
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              <Globe className="w-4 h-4 inline mr-2" />
              Panel Domain
            </label>
            <input
              type="text"
              value={config.panel.domain}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  panel: { ...prev.panel, domain: e.target.value },
                }))
              }
              placeholder="backup.example.com"
              className="w-full px-4 py-3 bg-black/30 border border-white/10 rounded-xl focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Port */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Port
            </label>
            <input
              type="number"
              value={config.panel.port}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  panel: { ...prev.panel, port: parseInt(e.target.value) || 2222 },
                }))
              }
              placeholder="2222"
              className="w-full px-4 py-3 bg-black/30 border border-white/10 rounded-xl focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Base Path */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Base Path (optional)
            </label>
            <input
              type="text"
              value={config.panel.basePath}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  panel: { ...prev.panel, basePath: e.target.value },
                }))
              }
              placeholder="/el3pax8TUEHhnGnkrY"
              className="w-full px-4 py-3 bg-black/30 border border-white/10 rounded-xl focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Username */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              <Key className="w-4 h-4 inline mr-2" />
              Username
            </label>
            <input
              type="text"
              value={config.panel.username}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  panel: { ...prev.panel, username: e.target.value },
                }))
              }
              placeholder="admin"
              className="w-full px-4 py-3 bg-black/30 border border-white/10 rounded-xl focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={config.panel.password}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    panel: { ...prev.panel, password: e.target.value },
                  }))
                }
                placeholder="••••••••"
                className="w-full px-4 py-3 bg-black/30 border border-white/10 rounded-xl focus:outline-none focus:border-emerald-500 pr-12"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
              >
                {showPassword ? (
                  <EyeOff className="w-5 h-5" />
                ) : (
                  <Eye className="w-5 h-5" />
                )}
              </button>
            </div>
          </div>

          {/* HTTPS Toggle */}
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="useHttps"
              checked={config.panel.useHttps}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  panel: { ...prev.panel, useHttps: e.target.checked },
                }))
              }
              className="w-5 h-5 rounded bg-black/30 border-white/10 text-emerald-500 focus:ring-emerald-500"
            />
            <label htmlFor="useHttps" className="text-gray-300">
              Use HTTPS
            </label>
          </div>

          {/* Test Connection Button */}
          <div className="flex items-end">
            <button
              onClick={testConnection}
              disabled={testing}
              className="flex items-center gap-2 px-4 py-3 bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 rounded-xl transition-colors disabled:opacity-50"
            >
              {testing ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <RefreshCw className="w-5 h-5" />
              )}
              <span>Test Connection</span>
            </button>
          </div>
        </div>

        {/* Test Result */}
        {testResult && (
          <div
            className={`mt-4 p-4 rounded-xl flex items-center gap-3 ${
              testResult.success
                ? "bg-emerald-500/20 text-emerald-400"
                : "bg-red-500/20 text-red-400"
            }`}
          >
            {testResult.success ? (
              <CheckCircle className="w-5 h-5 flex-shrink-0" />
            ) : (
              <XCircle className="w-5 h-5 flex-shrink-0" />
            )}
            <span>{testResult.message}</span>
          </div>
        )}
      </div>

      {/* Client UUIDs */}
      <div className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-purple-500/20 rounded-lg">
            <Shield className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <h2 className="text-lg font-semibold">Client UUIDs</h2>
            <p className="text-gray-400 text-sm">
              UUIDs to enable/disable when backup activates ({config.clientUuids.length} configured)
            </p>
          </div>
        </div>

        {/* Add New UUID */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <input
            type="text"
            value={newUuidName}
            onChange={(e) => setNewUuidName(e.target.value)}
            placeholder="Client name (e.g., dialog_router)"
            className="flex-1 px-4 py-3 bg-black/30 border border-white/10 rounded-xl focus:outline-none focus:border-emerald-500"
          />
          <input
            type="text"
            value={newUuid}
            onChange={(e) => setNewUuid(e.target.value)}
            placeholder="UUID (e.g., 9f14c633-caab-4883-9960-6ccad30d7424)"
            className="flex-[2] px-4 py-3 bg-black/30 border border-white/10 rounded-xl focus:outline-none focus:border-emerald-500 font-mono text-sm"
          />
          <button
            onClick={addUuid}
            className="flex items-center gap-2 px-4 py-3 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 rounded-xl transition-colors whitespace-nowrap"
          >
            <Plus className="w-5 h-5" />
            <span>Add UUID</span>
          </button>
        </div>

        {/* UUID List */}
        {config.clientUuids.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <Shield className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No client UUIDs configured</p>
            <p className="text-sm">Add UUIDs above to manage backup clients</p>
          </div>
        ) : (
          <div className="space-y-3">
            {config.clientUuids.map((client, index) => (
              <div
                key={client.uuid}
                className={`flex items-center gap-3 p-4 rounded-xl border ${
                  client.enabled
                    ? "bg-emerald-500/10 border-emerald-500/30"
                    : "bg-gray-500/10 border-gray-500/30"
                }`}
              >
                <span className="text-gray-500 w-6 text-center">{index + 1}</span>

                <input
                  type="text"
                  value={client.name}
                  onChange={(e) => updateUuidName(client.uuid, e.target.value)}
                  className="w-32 sm:w-40 px-3 py-2 bg-black/30 border border-white/10 rounded-lg text-sm focus:outline-none focus:border-emerald-500"
                />

                <code className="flex-1 text-xs sm:text-sm font-mono text-gray-400 truncate">
                  {client.uuid}
                </code>

                <button
                  onClick={() => toggleUuid(client.uuid)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    client.enabled
                      ? "bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30"
                      : "bg-gray-500/20 text-gray-400 hover:bg-gray-500/30"
                  }`}
                >
                  {client.enabled ? "Active" : "Disabled"}
                </button>

                <button
                  onClick={() => removeUuid(client.uuid)}
                  className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Notifications */}
      <div className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-orange-500/20 rounded-lg">
            <Bell className="w-5 h-5 text-orange-400" />
          </div>
          <div>
            <h2 className="text-lg font-semibold">Notifications</h2>
            <p className="text-gray-400 text-sm">
              SMS alerts when backup system activates
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {/* Admin Phone */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Admin Phone Number
            </label>
            <input
              type="text"
              value={config.notifications.adminPhone}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  notifications: {
                    ...prev.notifications,
                    adminPhone: e.target.value,
                  },
                }))
              }
              placeholder="94767722791"
              className="w-full px-4 py-3 bg-black/30 border border-white/10 rounded-xl focus:outline-none focus:border-emerald-500"
            />
            <p className="text-xs text-gray-500 mt-1">
              Include country code without + (e.g., 94 for Sri Lanka)
            </p>
          </div>

          {/* Enable SMS Toggle */}
          <div className="flex items-center gap-3 self-center">
            <input
              type="checkbox"
              id="enableSms"
              checked={config.notifications.enableSms}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  notifications: {
                    ...prev.notifications,
                    enableSms: e.target.checked,
                  },
                }))
              }
              className="w-5 h-5 rounded bg-black/30 border-white/10 text-emerald-500 focus:ring-emerald-500"
            />
            <label htmlFor="enableSms" className="text-gray-300">
              Enable SMS Notifications
            </label>
          </div>
        </div>
      </div>

      {/* Help Section */}
      <div className="bg-blue-500/10 border border-blue-500/30 rounded-2xl p-6">
        <h3 className="font-semibold text-blue-400 mb-3">How it works</h3>
        <ul className="space-y-2 text-sm text-gray-300">
          <li>• When any main server goes offline, the backup system automatically enables all configured client UUIDs in the backup panel</li>
          <li>• Users will see backup configs in their dashboard with a warning banner</li>
          <li>• You&apos;ll receive an SMS notification (if enabled) about the server status</li>
          <li>• When all main servers come back online, backup clients are disabled automatically</li>
          <li>• Health checks run every 1 minute via cron job (in production), UI refreshes every 30 seconds</li>
        </ul>
      </div>
    </div>
  );
}
