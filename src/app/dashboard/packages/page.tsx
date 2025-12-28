"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, ArrowLeft } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import Sidebar from "@/components/dashboard/Sidebar";
import PackagesPage from "@/components/dashboard/PackagesPage";

export default function PackagesRoute() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0f0d]">
        <div className="w-16 h-16 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  // Create a user object compatible with Sidebar
  const userForSidebar = {
    name: user.name || `+${user.phone}`,
    email: user.phone,
    image: null as string | null,
  };

  return (
    <div className="min-h-screen">
      {/* Mobile Header */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-50 glass-dark flex items-center justify-between px-4 py-3 border-b border-white/10">
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 rounded-lg hover:bg-white/10 transition-colors"
        >
          {mobileMenuOpen ? (
            <X className="w-6 h-6" />
          ) : (
            <Menu className="w-6 h-6" />
          )}
        </button>
        <span className="font-bold text-lg">DragonForce</span>
        <button
          onClick={() => router.push("/dashboard")}
          className="p-2 rounded-lg hover:bg-white/10 transition-colors"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
      </header>

      <div className="flex">
        {/* Desktop Sidebar */}
        <div className="hidden lg:block">
          <Sidebar
            activeTab="packages"
            setActiveTab={(tab) => router.push(tab === "home" ? "/dashboard" : `/dashboard/${tab}`)}
            collapsed={sidebarCollapsed}
            setCollapsed={setSidebarCollapsed}
            user={userForSidebar}
          />
        </div>

        {/* Mobile Sidebar Overlay */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-40">
            <div
              className="absolute inset-0 bg-black/50"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="absolute left-0 top-0 bottom-0 w-64">
              <Sidebar
                activeTab="packages"
                setActiveTab={(tab) => {
                  router.push(tab === "home" ? "/dashboard" : `/dashboard/${tab}`);
                  setMobileMenuOpen(false);
                }}
                collapsed={false}
                setCollapsed={() => {}}
                user={userForSidebar}
                isMobile
              />
            </div>
          </div>
        )}

        {/* Main Content */}
        <main
          className={`flex-1 min-h-screen transition-all duration-300 pt-16 lg:pt-0 ${
            sidebarCollapsed ? "lg:ml-20" : "lg:ml-64"
          }`}
        >
          <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
            <PackagesPage />
          </div>
        </main>
      </div>
    </div>
  );
}
