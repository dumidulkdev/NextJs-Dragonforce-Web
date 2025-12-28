"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Package,
  CheckCircle,
  XCircle,
  Clock,
  Loader2,
  Eye,
  ShoppingBag,
  Search,
  Filter,
  Hash,
  User,
  Server,
  Calendar,
  Receipt,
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
    duration_days: number;
  };
  server: {
    id: string;
    name: string;
    flag: string;
    server_tier: string;
  };
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    revenue: 0,
  });

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const res = await fetch("/api/admin/orders");
      const data = await res.json();
      if (data.orders) {
        setOrders(data.orders);
        // Calculate stats
        const pending = data.orders.filter((o: Order) => o.status === "pending").length;
        const approved = data.orders.filter((o: Order) => o.status === "approved" || o.status === "completed").length;
        const rejected = data.orders.filter((o: Order) => o.status === "rejected").length;
        const revenue = data.orders
          .filter((o: Order) => o.status === "approved" || o.status === "completed")
          .reduce((sum: number, o: Order) => sum + o.total_price, 0);

        setStats({
          total: data.orders.length,
          pending,
          approved,
          rejected,
          revenue,
        });
      }
    } catch (error) {
      console.error("Failed to fetch orders:", error);
      toast.error("Failed to load orders");
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
      case "approved":
        return <CheckCircle className="w-4 h-4 text-green-400" />;
      case "rejected":
        return <XCircle className="w-4 h-4 text-red-400" />;
      case "pending":
        return <Clock className="w-4 h-4 text-yellow-400" />;
      default:
        return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      completed: "bg-green-500/20 text-green-400",
      approved: "bg-green-500/20 text-green-400",
      rejected: "bg-red-500/20 text-red-400",
      pending: "bg-yellow-500/20 text-yellow-400",
    };
    return styles[status] || "bg-gray-500/20 text-gray-400";
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Filter orders
  const filteredOrders = orders.filter((order) => {
    // Filter by status
    if (filter !== "all" && order.status !== filter) return false;

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        order.verification_token.toLowerCase().includes(query) ||
        order.user?.phone?.toLowerCase().includes(query) ||
        order.user?.name?.toLowerCase().includes(query) ||
        order.package?.name?.toLowerCase().includes(query)
      );
    }

    return true;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Orders</h1>
          <p className="text-gray-400">Manage customer orders and payment requests</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="glass rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
              <ShoppingBag className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <p className="text-gray-400 text-xs">Total</p>
              <p className="text-xl font-bold">{stats.total}</p>
            </div>
          </div>
        </div>
        <div className="glass rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-yellow-500/20 flex items-center justify-center">
              <Clock className="w-5 h-5 text-yellow-400" />
            </div>
            <div>
              <p className="text-gray-400 text-xs">Pending</p>
              <p className="text-xl font-bold text-yellow-400">{stats.pending}</p>
            </div>
          </div>
        </div>
        <div className="glass rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-green-400" />
            </div>
            <div>
              <p className="text-gray-400 text-xs">Approved</p>
              <p className="text-xl font-bold text-green-400">{stats.approved}</p>
            </div>
          </div>
        </div>
        <div className="glass rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-red-500/20 flex items-center justify-center">
              <XCircle className="w-5 h-5 text-red-400" />
            </div>
            <div>
              <p className="text-gray-400 text-xs">Rejected</p>
              <p className="text-xl font-bold text-red-400">{stats.rejected}</p>
            </div>
          </div>
        </div>
        <div className="glass rounded-xl p-4 col-span-2 md:col-span-1">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
              <Receipt className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <p className="text-gray-400 text-xs">Revenue</p>
              <p className="text-xl font-bold text-emerald-400">
                Rs. {stats.revenue.toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
          <input
            type="text"
            placeholder="Search by token, phone, or package..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-emerald-500"
          />
        </div>
        <div className="flex gap-2">
          {["all", "pending", "approved", "rejected"].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors capitalize ${
                filter === status
                  ? "bg-emerald-500 text-white"
                  : "bg-white/5 text-gray-400 hover:bg-white/10"
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Table */}
      {filteredOrders.length === 0 ? (
        <div className="glass rounded-2xl p-12 text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gray-500/20 flex items-center justify-center">
            <Filter className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-xl font-semibold mb-2">No Orders Found</h3>
          <p className="text-gray-400">
            {searchQuery || filter !== "all"
              ? "Try adjusting your filters"
              : "No orders have been placed yet"}
          </p>
        </div>
      ) : (
        <div className="glass rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left py-4 px-6 text-gray-400 font-medium text-sm">
                    Order
                  </th>
                  <th className="text-left py-4 px-6 text-gray-400 font-medium text-sm">
                    Customer
                  </th>
                  <th className="text-left py-4 px-6 text-gray-400 font-medium text-sm">
                    Package
                  </th>
                  <th className="text-left py-4 px-6 text-gray-400 font-medium text-sm">
                    Server
                  </th>
                  <th className="text-left py-4 px-6 text-gray-400 font-medium text-sm">
                    Amount
                  </th>
                  <th className="text-left py-4 px-6 text-gray-400 font-medium text-sm">
                    Status
                  </th>
                  <th className="text-left py-4 px-6 text-gray-400 font-medium text-sm">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="border-b border-white/5 hover:bg-white/5 transition-colors"
                  >
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                          <Hash className="w-5 h-5 text-emerald-400" />
                        </div>
                        <div>
                          <p className="font-mono text-sm font-medium">
                            {order.verification_token}
                          </p>
                          <p className="text-gray-500 text-xs">
                            {formatDate(order.created_at)}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-gray-500" />
                        <div>
                          <p className="text-sm">{order.user?.name || "Unknown"}</p>
                          <p className="text-gray-500 text-xs">{order.user?.phone}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-2">
                        <Package className="w-4 h-4 text-gray-500" />
                        <div>
                          <p className="text-sm">{order.package?.name}</p>
                          <p className="text-gray-500 text-xs">
                            {order.quantity}x • {order.package?.duration_days} days
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{order.server?.flag}</span>
                        <div>
                          <p className="text-sm">{order.server?.name}</p>
                          {order.server?.server_tier === "highend" && (
                            <span className="text-xs text-yellow-400">High-End</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div>
                        <p className="font-semibold text-emerald-400">
                          Rs. {order.total_price.toLocaleString()}
                        </p>
                        {order.promo_code && (
                          <p className="text-xs text-purple-400">
                            {order.promo_code} (-{order.discount_percentage}%)
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${getStatusBadge(
                          order.status
                        )}`}
                      >
                        {getStatusIcon(order.status)}
                        <span className="capitalize">{order.status}</span>
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 transition-colors text-sm"
                      >
                        <Eye className="w-4 h-4" />
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
