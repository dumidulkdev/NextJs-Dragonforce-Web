"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Plus, Edit2, Trash2, Check, X } from "lucide-react";
import toast from "react-hot-toast";

interface Package {
  id: string;
  name: string;
  description: string | null;
  price: number;
  duration_days: number;
  data_limit_gb: number | null;
  server_access: number | null;
  features: string[];
  is_active: boolean;
  created_at: string;
}

export default function PackagesPage() {
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const fetchPackages = async () => {
    try {
      const response = await fetch("/api/admin/packages");
      const data = await response.json();
      setPackages(data.packages || []);
    } catch (error) {
      console.error("Failed to fetch packages:", error);
      toast.error("Failed to load packages");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPackages();
  }, []);

  const handleDelete = async (id: string) => {
    try {
      const response = await fetch(`/api/admin/packages/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to delete");
      }

      toast.success("Package deleted successfully");
      setPackages(packages.filter((p) => p.id !== id));
    } catch {
      toast.error("Failed to delete package");
    } finally {
      setDeleteId(null);
    }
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Packages</h1>
          <p className="text-gray-400 mt-1">Manage VPN subscription packages</p>
        </div>
        <Link
          href="/admin/packages/new"
          className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-400 rounded-xl text-black font-semibold hover:opacity-90 transition-opacity"
        >
          <Plus className="w-5 h-5" />
          <span className="hidden sm:inline">Add Package</span>
        </Link>
      </div>

      {/* Packages Table */}
      <div className="bg-white/5 border border-gray-800 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-800 text-left">
                <th className="px-4 py-4 text-sm font-medium text-gray-400">Name</th>
                <th className="px-4 py-4 text-sm font-medium text-gray-400">Price</th>
                <th className="px-4 py-4 text-sm font-medium text-gray-400 hidden sm:table-cell">Duration</th>
                <th className="px-4 py-4 text-sm font-medium text-gray-400 hidden md:table-cell">Data Limit</th>
                <th className="px-4 py-4 text-sm font-medium text-gray-400">Status</th>
                <th className="px-4 py-4 text-sm font-medium text-gray-400 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {packages.length > 0 ? (
                packages.map((pkg) => (
                  <tr key={pkg.id} className="border-b border-gray-800/50 hover:bg-white/5">
                    <td className="px-4 py-4">
                      <div>
                        <p className="font-medium">{pkg.name}</p>
                        <p className="text-sm text-gray-500 line-clamp-1">{pkg.description}</p>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-emerald-400 font-semibold">
                      ${pkg.price.toFixed(2)}
                    </td>
                    <td className="px-4 py-4 text-gray-400 hidden sm:table-cell">
                      {pkg.duration_days} days
                    </td>
                    <td className="px-4 py-4 text-gray-400 hidden md:table-cell">
                      {pkg.data_limit_gb ? `${pkg.data_limit_gb} GB` : "Unlimited"}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs ${
                          pkg.is_active
                            ? "bg-emerald-500/20 text-emerald-400"
                            : "bg-red-500/20 text-red-400"
                        }`}
                      >
                        {pkg.is_active ? (
                          <>
                            <Check className="w-3 h-3" /> Active
                          </>
                        ) : (
                          <>
                            <X className="w-3 h-3" /> Inactive
                          </>
                        )}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/admin/packages/${pkg.id}`}
                          className="p-2 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-all"
                        >
                          <Edit2 className="w-4 h-4" />
                        </Link>
                        {deleteId === pkg.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleDelete(pkg.id)}
                              className="p-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setDeleteId(null)}
                              className="p-2 rounded-lg hover:bg-white/10 text-gray-400"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setDeleteId(pkg.id)}
                            className="p-2 rounded-lg hover:bg-red-500/20 text-gray-400 hover:text-red-400 transition-all"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-gray-500">
                    No packages found. Create your first package!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
