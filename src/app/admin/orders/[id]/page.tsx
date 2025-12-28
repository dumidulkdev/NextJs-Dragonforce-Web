"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Package,
  CheckCircle,
  XCircle,
  Clock,
  Loader2,
  User,
  Server,
  Calendar,
  Hash,
  Receipt,
  FileImage,
  CreditCard,
  Tag,
  ExternalLink,
  AlertCircle,
  X,
  FileText,
} from "lucide-react";
import toast from "react-hot-toast";

interface Order {
  id: string;
  user_id: string;
  quantity: number;
  unit_price: number;
  tier_fee: number;
  server_tier: string;
  discount_amount: number;
  discount_percentage: number;
  total_price: number;
  promo_code: string | null;
  duration_override_days?: number | null;
  applied_benefit_type?: string | null;
  verification_token: string;
  payment_slip_url: string | null;
  status: string;
  admin_notes: string | null;
  created_at: string;
  processed_at: string | null;
  user: {
    id: string;
    phone: string;
    name: string | null;
  };
  package: {
    id: string;
    name: string;
    description: string | null;
    price: number;
    duration_days: number;
  };
  server: {
    id: string;
    name: string;
    location: string;
    flag: string;
    server_tier: string;
  };
}

interface ConfigInput {
  name: string;
  data: string;
  panelEmail: string; // Email used in 3X-UI panel for traffic tracking
}

export default function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [adminNotes, setAdminNotes] = useState("");
  const [showSlipModal, setShowSlipModal] = useState(false);
  const [showConfigModal, setShowConfigModal] = useState(false);

  // Config inputs for approval
  const [highendConfig, setHighendConfig] = useState<ConfigInput>({ name: "", data: "", panelEmail: "" });
  const [torrentConfig, setTorrentConfig] = useState<ConfigInput>({ name: "", data: "", panelEmail: "" });
  const [lowendConfig, setLowendConfig] = useState<ConfigInput>({ name: "", data: "", panelEmail: "" });

  // Generate random 8-character alphanumeric string
  const generateRandomString = () => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let result = "";
    for (let i = 0; i < 8; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  useEffect(() => {
    fetchOrder();
  }, [id]);

  const fetchOrder = async () => {
    try {
      const res = await fetch(`/api/admin/orders/${id}`);
      if (!res.ok) throw new Error("Order not found");
      const data = await res.json();
      setOrder(data.order);
      setAdminNotes(data.order.admin_notes || "");
    } catch (error) {
      console.error(error);
      toast.error("Failed to load order");
      router.push("/admin/orders");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (newStatus: "approved" | "rejected") => {
    if (!order) return;

    if (newStatus === "rejected" && !adminNotes.trim()) {
      toast.error("Please add a note explaining why the order was rejected");
      return;
    }

    // For approval, show config modal instead of direct approval
    if (newStatus === "approved") {
      // Pre-fill config names with package name, server name, tier, and random ID
      const packageName = order.package?.name || "Config";
      const serverName = order.server?.name || "Server";
      const serverTier = order.server?.server_tier;

      if (serverTier === "highend") {
        setHighendConfig({
          name: `${packageName} - ${serverName} (High-End) - ${generateRandomString()}`,
          data: "",
          panelEmail: ""
        });
        setTorrentConfig({
          name: `${packageName} - ${serverName} (Torrent) - ${generateRandomString()}`,
          data: "",
          panelEmail: ""
        });
      } else if (serverTier === "torrent") {
        setTorrentConfig({
          name: `${packageName} - ${serverName} (Torrent) - ${generateRandomString()}`,
          data: "",
          panelEmail: ""
        });
      } else {
        setLowendConfig({
          name: `${packageName} - ${serverName} (Low-End) - ${generateRandomString()}`,
          data: "",
          panelEmail: ""
        });
      }
      setShowConfigModal(true);
      return;
    }

    // For rejection, proceed directly
    await processOrder(newStatus, null);
  };

  const handleApproveWithConfigs = async () => {
    if (!order) return;

    const serverTier = order.server?.server_tier;

    // Validate configs based on server tier
    if (serverTier === "highend") {
      if (!highendConfig.name.trim() || !highendConfig.data.trim() || !highendConfig.panelEmail.trim()) {
        toast.error("Please fill in all High-End config fields (name, panel email, and data)");
        return;
      }
      if (!torrentConfig.name.trim() || !torrentConfig.data.trim() || !torrentConfig.panelEmail.trim()) {
        toast.error("Please fill in all Torrent config fields (name, panel email, and data)");
        return;
      }
    } else if (serverTier === "torrent") {
      if (!torrentConfig.name.trim() || !torrentConfig.data.trim() || !torrentConfig.panelEmail.trim()) {
        toast.error("Please fill in all Torrent config fields (name, panel email, and data)");
        return;
      }
    } else {
      if (!lowendConfig.name.trim() || !lowendConfig.data.trim() || !lowendConfig.panelEmail.trim()) {
        toast.error("Please fill in all Low-End config fields (name, panel email, and data)");
        return;
      }
    }

    const configs = serverTier === "highend"
      ? [
          { name: highendConfig.name, type: "highend", data: highendConfig.data, panelEmail: highendConfig.panelEmail },
          { name: torrentConfig.name, type: "torrent", data: torrentConfig.data, panelEmail: torrentConfig.panelEmail },
        ]
      : serverTier === "torrent"
        ? [{ name: torrentConfig.name, type: "torrent", data: torrentConfig.data, panelEmail: torrentConfig.panelEmail }]
        : [{ name: lowendConfig.name, type: "lowend", data: lowendConfig.data, panelEmail: lowendConfig.panelEmail }];

    await processOrder("approved", configs);
    setShowConfigModal(false);
  };

  const processOrder = async (
    newStatus: "approved" | "rejected",
    configs: { name: string; type: string; data: string; panelEmail: string }[] | null
  ) => {
    setProcessing(true);
    try {
      const res = await fetch(`/api/admin/orders/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: newStatus,
          admin_notes: adminNotes.trim() || null,
          configs: configs,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to update order");
      }

      toast.success(`Order ${newStatus}!`);
      fetchOrder(); // Refresh
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : "Failed to update order");
    } finally {
      setProcessing(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
      case "approved":
        return <CheckCircle className="w-5 h-5 text-green-400" />;
      case "rejected":
        return <XCircle className="w-5 h-5 text-red-400" />;
      case "pending":
        return <Clock className="w-5 h-5 text-yellow-400" />;
      default:
        return <Clock className="w-5 h-5 text-gray-400" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      completed: "bg-green-500/20 text-green-400 border-green-500/30",
      approved: "bg-green-500/20 text-green-400 border-green-500/30",
      rejected: "bg-red-500/20 text-red-400 border-red-500/30",
      pending: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
    };
    return styles[status] || "bg-gray-500/20 text-gray-400 border-gray-500/30";
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
      </div>
    );
  }

  if (!order) return null;

  const baseDuration = order.package?.duration_days || 0;
  const rawBonusDuration = order.duration_override_days || 0;
  const normalizedBonusDuration = order.applied_benefit_type === "two_year_validity"
    ? Math.min(rawBonusDuration || baseDuration, baseDuration)
    : rawBonusDuration;
  const totalDuration = baseDuration + normalizedBonusDuration;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          href="/admin/orders"
          className="p-2 rounded-xl bg-white/5 hover:bg-white/10 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold">Order Details</h1>
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium border ${getStatusBadge(
                order.status
              )}`}
            >
              {getStatusIcon(order.status)}
              <span className="capitalize">{order.status}</span>
            </span>
          </div>
          <p className="text-gray-400 flex items-center gap-2 mt-1">
            <Hash className="w-4 h-4" />
            {order.verification_token}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Customer Info */}
          <div className="glass rounded-2xl p-6">
            <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
              <User className="w-5 h-5 text-blue-400" />
              Customer Information
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-gray-400 text-sm">Name</p>
                <p className="font-medium">{order.user?.name || "Not provided"}</p>
              </div>
              <div>
                <p className="text-gray-400 text-sm">Phone</p>
                <p className="font-medium">{order.user?.phone}</p>
              </div>
              <div>
                <p className="text-gray-400 text-sm">Order Date</p>
                <p className="font-medium text-sm">{formatDate(order.created_at)}</p>
              </div>
              {order.processed_at && (
                <div>
                  <p className="text-gray-400 text-sm">Processed Date</p>
                  <p className="font-medium text-sm">{formatDate(order.processed_at)}</p>
                </div>
              )}
            </div>
          </div>

          {/* Package & Server */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="glass rounded-2xl p-6">
              <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
                <Package className="w-5 h-5 text-emerald-400" />
                Package
              </h2>
              <div className="space-y-2">
                <p className="text-xl font-bold">{order.package?.name}</p>
                <p className="text-gray-400 text-sm">{order.package?.description}</p>
                <div className="flex items-center gap-2 pt-2 flex-wrap">
                  <span className="px-2 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs">
                    Base: {baseDuration} Days
                  </span>
                  {normalizedBonusDuration > 0 && (
                    <span className="px-2 py-1 rounded-full bg-amber-500/20 text-amber-400 text-xs">
                      Bonus: +{normalizedBonusDuration} Days
                    </span>
                  )}
                  <span className="px-2 py-1 rounded-full bg-blue-500/20 text-blue-400 text-xs">
                    {order.quantity}x Quantity
                  </span>
                  {normalizedBonusDuration > 0 && (
                    <span className="px-2 py-1 rounded-full bg-emerald-600/20 text-emerald-300 text-xs">
                      Total Validity: {totalDuration} Days
                    </span>
                  )}
                </div>
                {order.applied_benefit_type === "two_year_validity" && (
                  <p className="text-xs text-amber-300 mt-2">
                    Two-year validity promo applied: base {baseDuration} days + {normalizedBonusDuration} bonus days.
                  </p>
                )}
              </div>
            </div>

            <div className="glass rounded-2xl p-6">
              <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
                <Server className="w-5 h-5 text-purple-400" />
                Server
              </h2>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{order.server?.flag}</span>
                  <p className="text-xl font-bold">{order.server?.name}</p>
                </div>
                <p className="text-gray-400 text-sm">{order.server?.location}</p>
                {order.server?.server_tier === "highend" && (
                  <span className="inline-flex px-2 py-1 rounded-full bg-yellow-500/20 text-yellow-400 text-xs">
                    High-End Server (+Rs. 3,000)
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Payment Slip */}
          <div className="glass rounded-2xl p-6">
            <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
              <FileImage className="w-5 h-5 text-pink-400" />
              Payment Slip
            </h2>
            {order.payment_slip_url ? (
              <div className="space-y-4">
                <div
                  className="relative aspect-video rounded-xl overflow-hidden bg-white/5 cursor-pointer"
                  onClick={() => setShowSlipModal(true)}
                >
                  <img
                    src={order.payment_slip_url}
                    alt="Payment Slip"
                    className="w-full h-full object-contain"
                  />
                  <div className="absolute inset-0 bg-black/50 opacity-0 hover:opacity-100 flex items-center justify-center transition-opacity">
                    <span className="text-white flex items-center gap-2">
                      <ExternalLink className="w-5 h-5" />
                      Click to view full size
                    </span>
                  </div>
                </div>
                <a
                  href={order.payment_slip_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-emerald-400 hover:text-emerald-300 text-sm"
                >
                  <ExternalLink className="w-4 h-4" />
                  Open in new tab
                </a>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-400">
                <FileImage className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No payment slip uploaded</p>
              </div>
            )}
          </div>

          {/* Admin Notes */}
          {order.status === "pending" && (
            <div className="glass rounded-2xl p-6">
              <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
                <AlertCircle className="w-5 h-5 text-yellow-400" />
                Admin Notes
              </h2>
              <textarea
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Add notes about this order (required for rejection)..."
                rows={4}
                className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-emerald-500 resize-none"
              />
            </div>
          )}

          {/* Existing Admin Notes */}
          {order.admin_notes && order.status !== "pending" && (
            <div className="glass rounded-2xl p-6">
              <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
                <AlertCircle className="w-5 h-5 text-gray-400" />
                Admin Notes
              </h2>
              <p className="text-gray-300">{order.admin_notes}</p>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="lg:col-span-1">
          <div className="glass rounded-2xl p-6 sticky top-24 space-y-6">
            {/* Price Breakdown */}
            <div>
              <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
                <Receipt className="w-5 h-5 text-emerald-400" />
                Price Breakdown
              </h2>
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Package ({order.quantity}x)</span>
                  <span>Rs. {(order.unit_price * order.quantity).toLocaleString()}</span>
                </div>
                {order.tier_fee > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className={order.server_tier === 'torrent' ? 'text-orange-400' : 'text-yellow-400'}>
                      {order.server_tier === 'torrent' ? 'Torrent Fee' : 'High-End Fee'}
                    </span>
                    <span className={order.server_tier === 'torrent' ? 'text-orange-400' : 'text-yellow-400'}>
                      + Rs. {order.tier_fee.toLocaleString()}
                    </span>
                  </div>
                )}
                {order.discount_amount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-green-400 flex items-center gap-1">
                      <Tag className="w-3 h-3" />
                      {order.promo_code} ({order.discount_percentage}%)
                    </span>
                    <span className="text-green-400">
                      - Rs. {order.discount_amount.toLocaleString()}
                    </span>
                  </div>
                )}
                <div className="border-t border-gray-700 pt-3">
                  <div className="flex justify-between">
                    <span className="font-semibold">Total</span>
                    <span className="text-2xl font-bold text-emerald-400">
                      Rs. {order.total_price.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Verification Token */}
            <div className="p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-xl">
              <p className="text-yellow-400 text-sm mb-2">Verification Token</p>
              <p className="text-2xl font-mono font-bold tracking-widest">
                {order.verification_token}
              </p>
              <p className="text-gray-400 text-xs mt-2">
                Check bank transfer note for this token
              </p>
            </div>

            {/* Action Buttons */}
            {order.status === "pending" && (
              <div className="space-y-3">
                <button
                  onClick={() => handleStatusUpdate("approved")}
                  disabled={processing}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-green-500 to-emerald-500 font-semibold hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {processing ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <>
                      <CheckCircle className="w-5 h-5" />
                      Approve Order
                    </>
                  )}
                </button>
                <button
                  onClick={() => handleStatusUpdate("rejected")}
                  disabled={processing}
                  className="w-full py-3 rounded-xl bg-red-500/20 text-red-400 border border-red-500/30 font-semibold hover:bg-red-500/30 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {processing ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <>
                      <XCircle className="w-5 h-5" />
                      Reject Order
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Payment Slip Modal */}
      {showSlipModal && order.payment_slip_url && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setShowSlipModal(false)}
        >
          <img
            src={order.payment_slip_url}
            alt="Payment Slip"
            className="max-w-full max-h-full object-contain"
          />
        </div>
      )}

      {/* Config Modal for Approval */}
      {showConfigModal && order && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#0a0f0d] border border-gray-700 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-700 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <FileText className="w-5 h-5 text-emerald-400" />
                  Add User Configs
                </h2>
                <p className="text-gray-400 text-sm mt-1">
                  {order.server?.server_tier === "highend"
                    ? "Add High-End and Torrent configs for this order"
                    : "Add Low-End config for this order"}
                </p>
              </div>
              <button
                onClick={() => setShowConfigModal(false)}
                className="p-2 hover:bg-white/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Order Info Summary */}
              <div className="p-4 bg-white/5 rounded-xl">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{order.server?.flag}</span>
                  <div>
                    <p className="font-semibold">{order.package?.name}</p>
                    <p className="text-gray-400 text-sm">
                      {order.server?.name} • {order.quantity}x • {totalDuration} days total
                    </p>
                  </div>
                  <span
                    className={`ml-auto px-2 py-1 rounded-full text-xs ${
                      order.server?.server_tier === "highend"
                        ? "bg-yellow-500/20 text-yellow-400"
                        : order.server?.server_tier === "torrent"
                          ? "bg-orange-500/20 text-orange-400"
                          : "bg-gray-500/20 text-gray-400"
                    }`}
                  >
                    {order.server?.server_tier === "highend" ? "High-End" : order.server?.server_tier === "torrent" ? "Torrent" : "Low-End"}
                  </span>
                </div>
              </div>

              {/* Config Inputs */}
              {order.server?.server_tier === "highend" ? (
                <>
                  {/* High-End Config */}
                  <div className="space-y-3">
                    <label className="block">
                      <span className="text-yellow-400 font-medium flex items-center gap-2">
                        <Server className="w-4 h-4" />
                        High-End Config
                      </span>
                    </label>
                    <input
                      type="text"
                      placeholder="Config name (e.g., Premium SG - High Speed)"
                      value={highendConfig.name}
                      onChange={(e) => setHighendConfig({ ...highendConfig, name: e.target.value })}
                      className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-yellow-500"
                    />
                    <input
                      type="text"
                      placeholder="Panel Email (e.g., BKMYVPQZ) - from 3X-UI panel"
                      value={highendConfig.panelEmail}
                      onChange={(e) => setHighendConfig({ ...highendConfig, panelEmail: e.target.value.toUpperCase() })}
                      className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-yellow-500 uppercase"
                    />
                    <textarea
                      placeholder="Paste V2Ray config here..."
                      value={highendConfig.data}
                      onChange={(e) => setHighendConfig({ ...highendConfig, data: e.target.value })}
                      rows={4}
                      className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-yellow-500 font-mono text-sm resize-none"
                    />
                  </div>

                  {/* Torrent Config (included with highend) */}
                  <div className="space-y-3">
                    <label className="block">
                      <span className="text-orange-400 font-medium flex items-center gap-2">
                        <Server className="w-4 h-4" />
                        Torrent Config (Included)
                      </span>
                    </label>
                    <input
                      type="text"
                      placeholder="Config name (e.g., Premium SG - Torrent)"
                      value={torrentConfig.name}
                      onChange={(e) => setTorrentConfig({ ...torrentConfig, name: e.target.value })}
                      className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-orange-500"
                    />
                    <input
                      type="text"
                      placeholder="Panel Email (e.g., XYZABC12) - from Torrent panel"
                      value={torrentConfig.panelEmail}
                      onChange={(e) => setTorrentConfig({ ...torrentConfig, panelEmail: e.target.value.toUpperCase() })}
                      className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-orange-500 uppercase"
                    />
                    <textarea
                      placeholder="Paste V2Ray torrent config here..."
                      value={torrentConfig.data}
                      onChange={(e) => setTorrentConfig({ ...torrentConfig, data: e.target.value })}
                      rows={4}
                      className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-orange-500 font-mono text-sm resize-none"
                    />
                  </div>
                </>
              ) : order.server?.server_tier === "torrent" ? (
                /* Torrent Only Config */
                <div className="space-y-3">
                  <label className="block">
                    <span className="text-orange-400 font-medium flex items-center gap-2">
                      <Server className="w-4 h-4" />
                      Torrent Config
                    </span>
                  </label>
                  <input
                    type="text"
                    placeholder="Config name (e.g., Torrent SG - P2P)"
                    value={torrentConfig.name}
                    onChange={(e) => setTorrentConfig({ ...torrentConfig, name: e.target.value })}
                    className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-orange-500"
                  />
                  <input
                    type="text"
                    placeholder="Panel Email (e.g., XYZABC12) - from Torrent panel"
                    value={torrentConfig.panelEmail}
                    onChange={(e) => setTorrentConfig({ ...torrentConfig, panelEmail: e.target.value.toUpperCase() })}
                    className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-orange-500 uppercase"
                  />
                  <textarea
                    placeholder="Paste V2Ray torrent config here..."
                    value={torrentConfig.data}
                    onChange={(e) => setTorrentConfig({ ...torrentConfig, data: e.target.value })}
                    rows={4}
                    className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-orange-500 font-mono text-sm resize-none"
                  />
                </div>
              ) : (
                /* Low-End Config */
                <div className="space-y-3">
                  <label className="block">
                    <span className="text-emerald-400 font-medium flex items-center gap-2">
                      <Server className="w-4 h-4" />
                      Low-End Config
                    </span>
                  </label>
                  <input
                    type="text"
                    placeholder="Config name (e.g., Basic SG - Standard)"
                    value={lowendConfig.name}
                    onChange={(e) => setLowendConfig({ ...lowendConfig, name: e.target.value })}
                    className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-emerald-500"
                  />
                  <input
                    type="text"
                    placeholder="Panel Email (e.g., BKMYVPQZ) - from 3X-UI panel"
                    value={lowendConfig.panelEmail}
                    onChange={(e) => setLowendConfig({ ...lowendConfig, panelEmail: e.target.value.toUpperCase() })}
                    className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-emerald-500 uppercase"
                  />
                  <textarea
                    placeholder="Paste V2Ray config here..."
                    value={lowendConfig.data}
                    onChange={(e) => setLowendConfig({ ...lowendConfig, data: e.target.value })}
                    rows={4}
                    className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-emerald-500 font-mono text-sm resize-none"
                  />
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-6 border-t border-gray-700 flex gap-3">
              <button
                onClick={() => setShowConfigModal(false)}
                className="flex-1 py-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleApproveWithConfigs}
                disabled={processing}
                className="flex-1 py-3 rounded-xl bg-gradient-to-r from-green-500 to-emerald-500 font-semibold hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {processing ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <CheckCircle className="w-5 h-5" />
                    Approve & Save Configs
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
