"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import Sidebar from "@/components/dashboard/Sidebar";
import DashboardHome from "@/components/dashboard/DashboardHome";
import PackagesPage from "@/components/dashboard/PackagesPage";
import BlogPage from "@/components/dashboard/BlogPage";
import HistoryPage from "@/components/dashboard/HistoryPage";
import ServersPage from "@/components/dashboard/ServersPage";
import ConfigsPage from "@/components/dashboard/ConfigsPage";
import BackupConfigsPage from "@/components/dashboard/BackupConfigsPage";
import DragonLoader from "@/components/DragonLoader";

export default function DashboardPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("home");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  // Close mobile menu when tab changes
  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0f0d]">
        <DragonLoader size="lg" text="Loading dashboard..." />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  // Create a user object compatible with components
  const userForComponents = {
    name: user.name || `+${user.phone}`,
    email: user.phone,
    image: null as string | null,
  };

  const renderContent = () => {
    switch (activeTab) {
      case "home":
        return <DashboardHome user={userForComponents} onNavigate={handleTabChange} />;
      case "packages":
        return <PackagesPage />;
      case "configs":
        return <ConfigsPage />;
      case "backup-configs":
        return <BackupConfigsPage />;
      case "blog":
        return <BlogPage />;
      case "history":
        return <HistoryPage />;
      case "servers":
        return <ServersPage />;
      default:
        return <DashboardHome user={userForComponents} onNavigate={handleTabChange} />;
    }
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
            <X className="w-6 h-6 text-white" />
          ) : (
            <Menu className="w-6 h-6 text-white" />
          )}
        </button>
        <span className="text-lg font-bold text-white">DragonForce</span>
        <div className="w-10" /> {/* Spacer for centering */}
      </header>

      {/* Mobile Overlay */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-40"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        className={`lg:block ${
          mobileMenuOpen ? "block" : "hidden"
        }`}
      >
        <Sidebar
          activeTab={activeTab}
          setActiveTab={handleTabChange}
          collapsed={sidebarCollapsed}
          setCollapsed={setSidebarCollapsed}
          user={userForComponents}
          isMobile={mobileMenuOpen}
        />
      </div>

      {/* Main Content */}
      <main
        className={`transition-all duration-300 pt-16 lg:pt-0 ${
          sidebarCollapsed ? "lg:ml-20" : "lg:ml-64"
        }`}
      >
        <div className="p-4 sm:p-6 lg:p-8">{renderContent()}</div>
      </main>
    </div>
  );
}
