"use client";

import Image from "next/image";
import {
  Home,
  Package,
  FileText,
  History,
  Server,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Shield,
  Key,
  Database,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  user: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
  isMobile?: boolean;
}

const menuItems = [
  { id: "home", label: "Home", icon: Home },
  { id: "packages", label: "Packages", icon: Package },
  { id: "configs", label: "My Configs", icon: Key },
  { id: "backup-configs", label: "Backup Configs", icon: Database },
  { id: "blog", label: "Blog", icon: FileText },
  { id: "history", label: "History", icon: History },
  { id: "servers", label: "Servers", icon: Server },
];

export default function Sidebar({
  activeTab,
  setActiveTab,
  collapsed,
  setCollapsed,
  user,
  isMobile = false,
}: SidebarProps) {
  const { logout } = useAuth();

  // On mobile, always show expanded sidebar
  const isCollapsed = isMobile ? false : collapsed;

  return (
    <aside
      className={`fixed left-0 h-screen glass-dark z-50 transition-all duration-300 flex flex-col ${
        isCollapsed ? "w-20" : "w-64"
      } ${isMobile ? "top-16" : "top-0"}`}
    >
      {/* Logo */}
      <div className={`p-4 sm:p-6 border-b border-white/10 ${isMobile ? "hidden" : "block"}`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-400/20 flex items-center justify-center flex-shrink-0 overflow-hidden">
            <Image
              src="/logo.png"
              alt="DragonForce"
              width={40}
              height={40}
              className="object-contain"
            />
          </div>
          {!isCollapsed && (
            <span className="text-lg font-bold bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">
              DragonForce
            </span>
          )}
        </div>
      </div>

      {/* Collapse button - hidden on mobile */}
      {!isMobile && (
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-emerald-500 hidden lg:flex items-center justify-center hover:bg-emerald-600 transition-colors shadow-lg"
        >
          {isCollapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      )}

      {/* Navigation */}
      <nav className="flex-1 py-4 sm:py-6 px-2 sm:px-3">
        <ul className="space-y-1 sm:space-y-2">
          {menuItems.map((item) => (
            <li key={item.id}>
              <button
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 sm:px-4 py-2.5 sm:py-3 rounded-xl transition-all duration-200 group ${
                  activeTab === item.id
                    ? "sidebar-active text-white"
                    : "text-gray-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <item.icon
                  className={`w-5 h-5 flex-shrink-0 transition-colors ${
                    activeTab === item.id
                      ? "text-emerald-400"
                      : "group-hover:text-emerald-400"
                  }`}
                />
                {!isCollapsed && (
                  <span className="font-medium text-sm sm:text-base">{item.label}</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      {/* User profile */}
      <div className="p-3 sm:p-4 border-t border-white/10">
        <div className="flex items-center gap-3 mb-3 sm:mb-4">
          {user.image ? (
            <Image
              src={user.image}
              alt={user.name || "User"}
              width={40}
              height={40}
              className="rounded-full ring-2 ring-emerald-500/50 w-8 h-8 sm:w-10 sm:h-10"
            />
          ) : (
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-emerald-500 to-teal-400 flex items-center justify-center">
              <span className="text-xs sm:text-sm font-bold">
                {user.name?.charAt(0) || "U"}
              </span>
            </div>
          )}
          {!isCollapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-xs sm:text-sm font-medium truncate">{user.name}</p>
              <p className="text-xs text-gray-500 truncate">{user.email}</p>
            </div>
          )}
        </div>

        <button
          onClick={logout}
          className={`w-full flex items-center gap-3 px-3 sm:px-4 py-2.5 sm:py-3 rounded-xl text-red-400 hover:bg-red-500/10 transition-all duration-200 ${
            isCollapsed ? "justify-center" : ""
          }`}
        >
          <LogOut className="w-5 h-5 flex-shrink-0" />
          {!isCollapsed && <span className="font-medium text-sm sm:text-base">Logout</span>}
        </button>
      </div>
    </aside>
  );
}
