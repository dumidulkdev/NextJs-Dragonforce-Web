"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import toast from "react-hot-toast";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [phoneNumber, setPhoneNumber] = useState("");
  const [loading, setLoading] = useState(false);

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

  const handleSendOTP = async () => {
    if (phoneNumber.length < 9) {
      toast.error("Please enter a valid phone number");
      return;
    }

    setLoading(true);

    try {
      // Check if user exists first
      const checkResponse = await fetch("/api/auth/check-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: phoneNumber }),
      });

      const checkData = await checkResponse.json();

      if (!checkResponse.ok || !checkData.exists) {
        toast.error("No account found with this phone number");
        return;
      }

      // Send OTP
      const otpResponse = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: phoneNumber }),
      });

      const otpData = await otpResponse.json();

      if (!otpResponse.ok) {
        toast.error(otpData.error || "Failed to send OTP");
        return;
      }

      toast.success("OTP sent successfully!");

      // Store data for OTP verification
      sessionStorage.setItem("pendingPasswordReset", JSON.stringify({
        phone: phoneNumber,
        type: "reset"
      }));

      // Redirect to OTP verification page
      router.push("/verify-otp?type=reset");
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
        {/* Title */}
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-center mb-3 sm:mb-4">
          Reset Password
        </h1>
        <p className="text-gray-400 text-center max-w-md mb-8 sm:mb-10 text-sm sm:text-base px-4">
          Enter your phone number and we&apos;ll send you an OTP to reset your password
        </p>

        {/* Form */}
        <div className="w-full max-w-md space-y-4 sm:space-y-5 px-2 sm:px-0">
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
                placeholder="77 123 4567"
                className="flex-1 px-3 sm:px-4 py-3 sm:py-4 bg-transparent border border-gray-700 rounded-r-xl text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50 transition-colors text-base sm:text-lg tracking-wider min-w-0"
              />
            </div>
          </div>

          {/* Send OTP Button */}
          <button
            onClick={handleSendOTP}
            disabled={phoneNumber.length < 9 || loading}
            className="w-full px-4 sm:px-6 py-3 sm:py-4 bg-gradient-to-r from-emerald-500 to-teal-400 rounded-xl text-black font-semibold flex items-center justify-between hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base mt-6"
          >
            <span className="flex items-center gap-2">
              {loading && <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />}
              {loading ? "Sending OTP..." : "Send OTP"}
            </span>
            <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          {/* Back to Login Link */}
          <p className="text-center text-gray-400 text-sm mt-6">
            Remember your password?{" "}
            <Link href="/login" className="text-emerald-400 hover:text-emerald-300 transition-colors">
              Login here
            </Link>
          </p>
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
