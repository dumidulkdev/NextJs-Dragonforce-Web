"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Users, Package, FileText, Server, TrendingUp } from "lucide-react";

interface Stats {
  totalUsers: number;
  activePackages: number;
  publishedPosts: number;
  activeServers: number;
}

interface RecentUser {
  id: string;
  phone: string;
  name: string | null;
  created_at: string;
  is_active: boolean;
}

interface RecentPost {
  id: string;
  title: string;
  is_published: boolean;
  created_at: string;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentUsers, setRecentUsers] = useState<RecentUser[]>([]);
  const [recentPosts, setRecentPosts] = useState<RecentPost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await fetch("/api/admin/stats");
        const data = await response.json();
        setStats(data.stats);
        setRecentUsers(data.recentUsers || []);
        setRecentPosts(data.recentPosts || []);
      } catch (error) {
        console.error("Failed to fetch stats:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const statCards = [
    {
      label: "Total Users",
      value: stats?.totalUsers || 0,
      icon: Users,
      color: "emerald",
    },
    {
      label: "Active Packages",
      value: stats?.activePackages || 0,
      icon: Package,
      color: "cyan",
    },
    {
      label: "Published Posts",
      value: stats?.publishedPosts || 0,
      icon: FileText,
      color: "purple",
    },
    {
      label: "Active Servers",
      value: stats?.activeServers || 0,
      icon: Server,
      color: "orange",
    },
  ];

  const getColorClasses = (color: string) => {
    const colors: Record<string, { bg: string; text: string; border: string }> = {
      emerald: {
        bg: "bg-emerald-500/10",
        text: "text-emerald-400",
        border: "border-emerald-500/20",
      },
      cyan: {
        bg: "bg-cyan-500/10",
        text: "text-cyan-400",
        border: "border-cyan-500/20",
      },
      purple: {
        bg: "bg-purple-500/10",
        text: "text-purple-400",
        border: "border-purple-500/20",
      },
      orange: {
        bg: "bg-orange-500/10",
        text: "text-orange-400",
        border: "border-orange-500/20",
      },
    };
    return colors[color];
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">Dashboard</h1>
        <p className="text-gray-400 mt-1">Welcome to the admin panel</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat) => {
          const colors = getColorClasses(stat.color);
          return (
            <div
              key={stat.label}
              className={`p-5 rounded-2xl border ${colors.border} ${colors.bg} backdrop-blur-sm`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">{stat.label}</p>
                  <p className={`text-3xl font-bold mt-1 ${colors.text}`}>
                    {stat.value}
                  </p>
                </div>
                <div className={`p-3 rounded-xl ${colors.bg}`}>
                  <stat.icon className={`w-6 h-6 ${colors.text}`} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Users */}
        <div className="p-5 rounded-2xl bg-white/5 border border-gray-800">
          <div className="flex items-center gap-2 mb-4">
            <Users className="w-5 h-5 text-emerald-400" />
            <h2 className="text-lg font-semibold">Recent Users</h2>
          </div>
          {recentUsers.length > 0 ? (
            <div className="space-y-3">
              {recentUsers.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center justify-between py-2 border-b border-gray-800 last:border-0"
                >
                  <div>
                    <p className="text-sm font-medium">
                      {user.name || "No Name"}
                    </p>
                    <p className="text-xs text-gray-400">+{user.phone}</p>
                  </div>
                  <div className="text-right">
                    <span
                      className={`text-xs px-2 py-1 rounded-full ${
                        user.is_active
                          ? "bg-emerald-500/20 text-emerald-400"
                          : "bg-red-500/20 text-red-400"
                      }`}
                    >
                      {user.is_active ? "Active" : "Inactive"}
                    </span>
                    <p className="text-xs text-gray-500 mt-1">
                      {new Date(user.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-sm">No users yet</p>
          )}
        </div>

        {/* Recent Posts */}
        <div className="p-5 rounded-2xl bg-white/5 border border-gray-800">
          <div className="flex items-center gap-2 mb-4">
            <FileText className="w-5 h-5 text-purple-400" />
            <h2 className="text-lg font-semibold">Recent Posts</h2>
          </div>
          {recentPosts.length > 0 ? (
            <div className="space-y-3">
              {recentPosts.map((post) => (
                <div
                  key={post.id}
                  className="flex items-center justify-between py-2 border-b border-gray-800 last:border-0"
                >
                  <div>
                    <p className="text-sm font-medium line-clamp-1">
                      {post.title}
                    </p>
                  </div>
                  <div className="text-right flex items-center gap-2">
                    <span
                      className={`text-xs px-2 py-1 rounded-full ${
                        post.is_published
                          ? "bg-emerald-500/20 text-emerald-400"
                          : "bg-yellow-500/20 text-yellow-400"
                      }`}
                    >
                      {post.is_published ? "Published" : "Draft"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-sm">No posts yet</p>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-500/10 to-teal-500/10 border border-emerald-500/20">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-5 h-5 text-emerald-400" />
          <h2 className="text-lg font-semibold">Quick Actions</h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Link
            href="/admin/packages/new"
            className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-gray-700 text-center transition-all"
          >
            <Package className="w-5 h-5 mx-auto mb-2 text-cyan-400" />
            <span className="text-sm">New Package</span>
          </Link>
          <Link
            href="/admin/posts/new"
            className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-gray-700 text-center transition-all"
          >
            <FileText className="w-5 h-5 mx-auto mb-2 text-purple-400" />
            <span className="text-sm">New Post</span>
          </Link>
          <Link
            href="/admin/servers"
            className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-gray-700 text-center transition-all"
          >
            <Server className="w-5 h-5 mx-auto mb-2 text-orange-400" />
            <span className="text-sm">Manage Servers</span>
          </Link>
          <Link
            href="/admin/users"
            className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-gray-700 text-center transition-all"
          >
            <Users className="w-5 h-5 mx-auto mb-2 text-emerald-400" />
            <span className="text-sm">View Users</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
