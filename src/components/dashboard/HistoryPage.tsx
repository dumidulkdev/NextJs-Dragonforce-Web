"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Package,
  CheckCircle,
  XCircle,
  Clock,
  Loader2,
  ShoppingBag,
  Calendar,
  Hash,
  Crown,
  Server,
  ArrowLeft,
} from "lucide-react";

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
  created_at: string;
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

export default function HistoryPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalSpent: 0,
    totalOrders: 0,
    pendingOrders: 0,
  });

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const res = await fetch("/api/orders");
      const data = await res.json();
      if (data.orders) {
        setOrders(data.orders);
        const completed = data.orders.filter(
          (o: Order) => o.status === "completed" || o.status === "approved"
        );
        const pending = data.orders.filter((o: Order) => o.status === "pending");
        setStats({
          totalSpent: completed.reduce((sum: number, o: Order) => sum + o.total_price, 0),
          totalOrders: data.orders.length,
          pendingOrders: pending.length,
        });
      }
    } catch (error) {
      console.error("Failed to fetch orders:", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
      case "approved":
        return <CheckCircle className="w-4 h-4" />;
      case "rejected":
        return <XCircle className="w-4 h-4" />;
      case "pending":
        return <Clock className="w-4 h-4" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  const getStatusStyle = (status: string) => {
    const styles: Record<string, string> = {
      completed: "bg-green-500/20 text-green-400 border-green-500/30",
      approved: "bg-green-500/20 text-green-400 border-green-500/30",
      rejected: "bg-red-500/20 text-red-400 border-red-500/30",
      pending: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
    };
    return styles[status] || "bg-gray-500/20 text-gray-400 border-gray-500/30";
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Back Button */}
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Dashboard
      </Link>

      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">Order History</h1>
        <p className="text-gray-400 mt-1">Track your purchases and orders</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        <div className="glass rounded-xl p-2 sm:p-4 min-h-[70px] sm:min-h-0">
          <p className="text-gray-400 text-[10px] sm:text-sm whitespace-nowrap">Total Spent</p>
          <p className="text-sm sm:text-2xl font-bold text-green-400 mt-0.5 sm:mt-1">
            <span className="sm:hidden">Rs.{stats.totalSpent.toLocaleString()}</span>
            <span className="hidden sm:inline">Rs. {stats.totalSpent.toLocaleString()}</span>
          </p>
        </div>
        <div className="glass rounded-xl p-2 sm:p-4 min-h-[70px] sm:min-h-0">
          <p className="text-gray-400 text-[10px] sm:text-sm whitespace-nowrap">Total Orders</p>
          <p className="text-base sm:text-2xl font-bold text-emerald-400 mt-0.5 sm:mt-1">
            {stats.totalOrders}
          </p>
        </div>
        <div className="glass rounded-xl p-2 sm:p-4 min-h-[70px] sm:min-h-0">
          <p className="text-gray-400 text-[10px] sm:text-sm">Pending</p>
          <p className="text-base sm:text-2xl font-bold text-yellow-400 mt-0.5 sm:mt-1">
            {stats.pendingOrders}
          </p>
        </div>
      </div>

      {/* Orders List */}
      {orders.length === 0 ? (
        <div className="glass rounded-2xl p-8 sm:p-12 text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-emerald-500/20 flex items-center justify-center">
            <ShoppingBag className="w-8 h-8 text-emerald-400" />
          </div>
          <h3 className="text-xl font-semibold mb-2">No Orders Yet</h3>
          <p className="text-gray-400 mb-6">You haven&apos;t made any purchases yet</p>
          <Link
            href="/dashboard/packages"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 font-semibold hover:opacity-90 transition-opacity"
          >
            <Package className="w-5 h-5" />
            Browse Packages
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="glass rounded-xl p-4 sm:p-5">
              {/* Order Header */}
              <div className="flex items-start justify-between gap-4 mb-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
                    <Package className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-400" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold truncate">{order.package.name}</h3>
                    <p className="text-gray-400 text-sm">
                      {order.quantity}x • {order.package.duration_days} days
                    </p>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border flex-shrink-0 ${getStatusStyle(
                    order.status
                  )}`}
                >
                  {getStatusIcon(order.status)}
                  <span className="capitalize hidden sm:inline">{order.status}</span>
                </span>
              </div>

              {/* Order Details Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 text-sm">
                {/* Server */}
                <div className="flex items-center gap-2 p-3 bg-white/5 rounded-lg">
                  <span className="text-xl">{order.server.flag}</span>
                  <div className="min-w-0">
                    <p className="text-gray-400 text-xs">Server</p>
                    <p className="font-medium truncate">{order.server.name}</p>
                  </div>
                </div>

                {/* Date */}
                <div className="p-3 bg-white/5 rounded-lg">
                  <p className="text-gray-400 text-xs flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    Date
                  </p>
                  <p className="font-medium">{formatDate(order.created_at)}</p>
                  <p className="text-gray-500 text-xs">{formatTime(order.created_at)}</p>
                </div>

                {/* Token */}
                <div className="p-3 bg-white/5 rounded-lg">
                  <p className="text-gray-400 text-xs flex items-center gap-1">
                    <Hash className="w-3 h-3" />
                    Token
                  </p>
                  <p className="font-mono font-medium">{order.verification_token}</p>
                </div>

                {/* Amount */}
                <div className="p-3 bg-white/5 rounded-lg">
                  <p className="text-gray-400 text-xs">Total</p>
                  <p className="font-bold text-emerald-400">
                    Rs. {order.total_price.toLocaleString()}
                  </p>
                  {order.discount_amount > 0 && (
                    <p className="text-green-400 text-xs">-{order.discount_percentage}%</p>
                  )}
                </div>
              </div>

              {/* Server Tier & Promo Badge */}
              <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-white/10">
                {order.server.server_tier === "highend" && (
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-yellow-500/20 text-yellow-400 text-xs">
                    <Crown className="w-3 h-3" />
                    High-End Server
                  </span>
                )}
                {order.server.server_tier === "lowend" && (
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-gray-500/20 text-gray-400 text-xs">
                    <Server className="w-3 h-3" />
                    Low-End Server
                  </span>
                )}
                {order.promo_code && (
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-purple-500/20 text-purple-400 text-xs">
                    Promo: {order.promo_code}
                  </span>
                )}
                {order.tier_fee > 0 && (
                  <span className={`text-xs ${order.server_tier === 'torrent' ? 'text-orange-400' : 'text-yellow-400'}`}>
                    +Rs. {order.tier_fee.toLocaleString()} {order.server_tier === 'torrent' ? 'torrent' : 'highend'} fee
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
