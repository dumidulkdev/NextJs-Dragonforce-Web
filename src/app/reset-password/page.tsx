"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Loader2, Eye, EyeOff, Lock } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import toast from "react-hot-toast";

export default function ResetPasswordPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [phone, setPhone] = useState("");

  // Get phone from session storage
  useEffect(() => {
    const resetData = sessionStorage.getItem("passwordResetVerified");
    if (!resetData) {
      router.push("/forgot-password");
      return;
    }

    const data = JSON.parse(resetData);
    setPhone(data.phone);
  }, [router]);

  // Redirect if already logged in
  useEffect(() => {
    if (!authLoading && user) {
      router.push("/dashboard");
    }
  }, [user, authLoading, router]);

  const validatePassword = (password: string) => {
    if (password.length < 6) {
      return "Password must be at least 6 characters";
    }
    return null;
  };

  const handleResetPassword = async () => {
    // Validate password
    const passwordError = validatePassword(newPassword);
    if (passwordError) {
      toast.error(passwordError);
      return;
    }

    // Check password match
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone,
          newPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        toast.error(data.error || "Failed to reset password");
        return;
      }

      // Clear session storage
      sessionStorage.removeItem("passwordResetVerified");
      sessionStorage.removeItem("pendingPasswordReset");

      toast.success("Password reset successful!");

      // Redirect to login with success message
      router.push("/login?reset=success");
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0f0d] text-white overflow-x-hidden flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between px-4 sm:px-6 md:px-8 py-4 sm:py-6">
        <Link href="/" className="flex items-center gap-2">
          <Image
            src="/logo.png"
            alt="DragonForce"
            width={32}
            height={32}
            className="object-contain"
          />
          <span className="text-lg sm:text-xl font-bold">DragonForce</span>
        </Link>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 md:px-8 py-8 sm:py-12">
        {/* Icon */}
        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 flex items-center justify-center mb-6 sm:mb-8">
          <Lock className="w-8 h-8 sm:w-10 sm:h-10 text-emerald-400" />
        </div>

        {/* Title */}
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-center mb-3 sm:mb-4">
          Set New Password
        </h1>
        <p className="text-gray-400 text-center max-w-md mb-8 sm:mb-10 text-sm sm:text-base px-4">
          Enter your new password below
        </p>

{/* Form */}
        <div className="w-full max-w-md space-y-4 sm:space-y-5 px-2 sm:px-0">
          {/* New Password Input */}
          <div className="relative">
            <label className="block text-sm text-gray-400 mb-2">New Password</label>
            <div className="relative">
              <input
                type={showNewPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                className="w-full px-3 sm:px-4 py-3 sm:py-4 bg-transparent border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50 transition-colors text-base pr-12"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
              >
                {showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Confirm Password Input */}
          <div className="relative">
            <label className="block text-sm text-gray-400 mb-2">Confirm Password</label>
            <div className="relative">
              <input
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                className="w-full px-3 sm:px-4 py-3 sm:py-4 bg-transparent border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50 transition-colors text-base pr-12"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
              >
                {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Password Requirements */}
          <div className="p-3 rounded-xl bg-white/5 border border-gray-700">
            <p className="text-xs text-gray-400">Password must be at least 6 characters long</p>
          </div>

          {/* Reset Button */}
          <button
            onClick={handleResetPassword}
            disabled={!newPassword || !confirmPassword || loading}
            className="w-full px-4 sm:px-6 py-3 sm:py-4 bg-gradient-to-r from-emerald-500 to-teal-400 rounded-xl text-black font-semibold flex items-center justify-between hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base mt-6"
          >
            <span className="flex items-center gap-2">
              {loading && <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />}
              {loading ? "Resetting..." : "Reset Password"}
            </span>
            <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-4 sm:py-6 flex flex-col sm:flex-row items-center justify-center sm:justify-between gap-2 px-4 sm:px-6 md:px-8 text-gray-500 text-xs sm:text-sm">
        <Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link>
        <span>Copyright@DragonForce 2024</span>
      </footer>
    </div>
  );
}
