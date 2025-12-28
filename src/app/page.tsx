"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import LandingPage from "@/components/LandingPage";
import DragonLoader from "@/components/DragonLoader";

export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // If user is logged in, redirect to dashboard
    if (!loading && user) {
      router.push("/dashboard");
    }
  }, [user, loading, router]);

  // Show dragon loader while checking auth
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0f0d]">
        <DragonLoader size="lg" text="Loading..." />
      </div>
    );
  }

  // If user is logged in, show loader while redirecting
  if (user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0f0d]">
        <DragonLoader size="lg" text="Redirecting to dashboard..." />
      </div>
    );
  }

  // Show landing page for unauthenticated users
  return <LandingPage />;
}
