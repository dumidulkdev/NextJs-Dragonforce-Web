"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Loader2, Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import toast from "react-hot-toast";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading, refreshSession } = useAuth();
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Check for success messages from redirects
  useEffect(() => {
    if (searchParams.get("reset") === "success") {
      toast.success("Password reset successful! Please login with your new password.");
    }
    if (searchParams.get("registered") === "success") {
      toast.success("Registration successful! Please login to continue.");
    }
  }, [searchParams]);

  // Redirect if already logged in
  useEffect(() => {
    if (!authLoading && user) {
      router.push("/dashboard");
    }
  }, [user, authLoading, router]);

  const formatPhoneDisplay = (value: string) => {
    const digits = value.replace(/\D/g, "");
    if (digits.length <= 2) return digits;
    if (digits.length <= 5) return `${digits.slice(0, 2)} ${digits.slice(2)}`;
    return `${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5, 9)}`;
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, "").slice(0, 9);
    setPhoneNumber(value);
  };

  const handleLogin = async () => {
    if (phoneNumber.length < 9) {
      toast.error("Please enter a valid phone number");
      return;
    }
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: phoneNumber, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        toast.error(data.error || "Invalid credentials");
        return;
      }

      toast.success("Login successful!");

      // Refresh session to get user data from cookie
      await refreshSession();

      // Redirect to dashboard
      router.push("/dashboard");
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleLogin();
    }
  };

  return (
    <>
      {/* Phone Number Input */}
      <div className="relative">
        <label className="block text-sm text-gray-400 mb-2">Phone Number</label>
        <div className="flex">
          <div className="flex items-center gap-1 sm:gap-2 px-3 sm:px-4 py-3 sm:py-4 bg-white/5 border border-gray-700 border-r-0 rounded-l-xl">
            <span className="text-lg sm:text-xl">🇱🇰</span>
            <span className="text-gray-400 text-sm sm:text-base">+94</span>
          </div>
          <input
            type="tel"
            value={formatPhoneDisplay(phoneNumber)}
            onChange={handlePhoneChange}
            onKeyPress={handleKeyPress}
            placeholder="77 123 4567"
            className="flex-1 px-3 sm:px-4 py-3 sm:py-4 bg-transparent border border-gray-700 rounded-r-xl text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50 transition-colors text-base sm:text-lg tracking-wider min-w-0"
          />
        </div>
      </div>

      {/* Password Input */}
      <div className="relative">
        <label className="block text-sm text-gray-400 mb-2">Password</label>
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Enter your password"
            className="w-full px-3 sm:px-4 py-3 sm:py-4 bg-transparent border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50 transition-colors text-base pr-12"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
          >
            {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Forgot Password Link */}
      <div className="text-right">
        <Link
          href="/forgot-password"
          className="text-emerald-400 hover:text-emerald-300 transition-colors text-sm"
        >
          Forgot password?
        </Link>
      </div>

      {/* Login Button */}
      <button
        onClick={handleLogin}
        disabled={phoneNumber.length < 9 || password.length < 6 || loading}
        className="w-full px-4 sm:px-6 py-3 sm:py-4 bg-gradient-to-r from-emerald-500 to-teal-400 rounded-xl text-black font-semibold flex items-center justify-between hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base"
      >
        <span className="flex items-center gap-2">
          {loading && <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />}
          {loading ? "Logging in..." : "Login"}
        </span>
        <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
      </button>

      {/* Register Link */}
      <p className="text-center text-gray-400 text-sm mt-6">
        Don&apos;t have an account?{" "}
        <Link href="/register" className="text-emerald-400 hover:text-emerald-300 transition-colors">
          Register here
        </Link>
      </p>
    </>
  );
}

export default function LoginPage() {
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
        {/* Title */}
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-center mb-3 sm:mb-4">
          Login to Your Account
        </h1>
        <p className="text-gray-400 text-center max-w-md mb-8 sm:mb-10 text-sm sm:text-base px-4">
          Access premium V2Ray configurations with new servers added every week
        </p>

        {/* Form */}
        <div className="w-full max-w-md space-y-4 sm:space-y-5 px-2 sm:px-0">
          <Suspense fallback={<div className="text-center text-gray-400">Loading...</div>}>
            <LoginForm />
          </Suspense>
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
