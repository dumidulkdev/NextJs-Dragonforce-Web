"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import toast from "react-hot-toast";

function VerifyOTPContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshSession } = useAuth();
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [pendingData, setPendingData] = useState<{
    phone: string;
    password?: string;
    name?: string;
    type: "register" | "reset";
  } | null>(null);

  const type = searchParams.get("type") || "register";

  useEffect(() => {
    // Get pending data from sessionStorage
    const storageKey = type === "register" ? "pendingRegistration" : "pendingPasswordReset";
    const stored = sessionStorage.getItem(storageKey);

    if (!stored) {
      router.push(type === "register" ? "/register" : "/forgot-password");
      return;
    }

    setPendingData(JSON.parse(stored));
  }, [type, router]);

  const formatPhoneDisplay = (phone: string) => {
    if (phone.length <= 2) return phone;
    if (phone.length <= 5) return `${phone.slice(0, 2)} ${phone.slice(2)}`;
    return `${phone.slice(0, 2)} ${phone.slice(2, 5)} ${phone.slice(5, 9)}`;
  };

  const handleVerifyOTP = async () => {
    if (otp.length !== 6 || !pendingData) return;
    setLoading(true);

    try {
      if (type === "register") {
        // Verify OTP and create user
        const response = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            phone: pendingData.phone,
            password: pendingData.password,
            name: pendingData.name,
            otp: otp,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          toast.error(data.error || "Registration failed");
          return;
        }

        // Clear pending data
        sessionStorage.removeItem("pendingRegistration");

        toast.success("Account created successfully!");

        // Refresh session and redirect
        await refreshSession();
        router.push("/dashboard");
      } else {
        // Verify OTP for password reset
        const response = await fetch("/api/auth/verify-reset-otp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            phone: pendingData.phone,
            otp: otp,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          toast.error(data.error || "Invalid OTP");
          return;
        }

        // Store verified state for reset password page
        sessionStorage.setItem("passwordResetVerified", JSON.stringify({
          phone: pendingData.phone,
          verified: true,
        }));

        // Clear pending reset data
        sessionStorage.removeItem("pendingPasswordReset");

        toast.success("OTP verified successfully!");
        router.push("/reset-password");
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    if (!pendingData) return;
    setLoading(true);

    try {
      const response = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: pendingData.phone }),
      });

      const data = await response.json();

      if (!response.ok) {
        toast.error(data.error || "Failed to resend OTP");
        return;
      }

      toast.success("OTP sent successfully!");
    } catch {
      toast.error("Failed to resend OTP");
    } finally {
      setLoading(false);
    }
  };

  if (!pendingData) {
    return (
      <div className="min-h-screen bg-[#0a0f0d] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
      </div>
    );
  }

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
          Verify Your Phone
        </h1>
        <p className="text-gray-400 text-center max-w-md mb-8 sm:mb-10 text-sm sm:text-base px-4">
          Enter the 6-digit code sent to
        </p>
        <p className="text-white font-medium text-lg mb-8">
          +94 {formatPhoneDisplay(pendingData.phone)}
        </p>

        {/* OTP Form */}
        <div className="w-full max-w-md space-y-4 sm:space-y-5 px-2 sm:px-0">
          {/* OTP Input */}
          <div className="relative">
            <input
              type="text"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="000000"
              maxLength={6}
              className="w-full px-4 sm:px-6 py-4 sm:py-5 bg-transparent border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50 transition-colors text-center text-2xl sm:text-3xl tracking-[0.4em] sm:tracking-[0.5em] font-mono"
              autoFocus
            />
          </div>

          {/* Verify Button */}
          <button
            onClick={handleVerifyOTP}
            disabled={otp.length !== 6 || loading}
            className="w-full px-4 sm:px-6 py-3 sm:py-4 bg-gradient-to-r from-emerald-500 to-teal-400 rounded-xl text-black font-semibold flex items-center justify-between hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base"
          >
            <span className="flex items-center gap-2">
              {loading && <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />}
              {loading ? "Verifying..." : type === "register" ? "Create Account" : "Verify OTP"}
            </span>
            <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          {/* Resend & Back Links */}
          <div className="flex flex-col items-center gap-3 mt-6">
            <button
              onClick={handleResendOTP}
              disabled={loading}
              className="text-emerald-400 hover:text-emerald-300 transition-colors text-sm"
            >
              Resend OTP
            </button>
            <Link
              href={type === "register" ? "/register" : "/forgot-password"}
              className="text-gray-400 hover:text-white transition-colors text-sm"
            >
              ← Go back
            </Link>
          </div>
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

export default function VerifyOTPPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#0a0f0d] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
      </div>
    }>
      <VerifyOTPContent />
    </Suspense>
  );
}
