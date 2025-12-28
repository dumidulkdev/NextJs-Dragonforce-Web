"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#050505] text-white">
      {/* Header */}
      <header className="border-b border-white/[0.05] bg-white/[0.02] backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="relative w-10 h-10 rounded-xl overflow-hidden">
              <Image src="/logo.png" alt="DragonForce" fill className="object-cover" />
            </div>
            <span className="text-lg font-bold">DragonForce</span>
          </Link>
          <Link
            href="/"
            className="flex items-center gap-2 text-sm text-white/60 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-4xl mx-auto px-4 py-16">
        <h1 className="text-4xl font-bold mb-2">Privacy Policy</h1>
        <p className="text-white/40 mb-12">Last Updated: December 2025</p>

        <div className="space-y-8 text-white/70 leading-relaxed">
          <section>
            <h2 className="text-xl font-semibold text-white mb-4">1. Information We Collect</h2>
            <p className="mb-4">We collect minimal information necessary to provide our VPN service:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Phone number (for account authentication via OTP)</li>
              <li>Payment information (processed securely via bank transfer)</li>
              <li>Basic usage data (connection times, data usage for billing purposes only)</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-4">2. No-Logs Policy</h2>
            <p className="mb-4">DragonForce operates under a strict no-logs policy. We do NOT track, collect, or store:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Your browsing history</li>
              <li>Traffic destination or content</li>
              <li>DNS queries</li>
              <li>IP addresses assigned to you during VPN sessions</li>
              <li>Connection timestamps beyond what&apos;s needed for billing</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-4">3. Data Security</h2>
            <p>
              All data transmitted through our VPN is encrypted using industry-standard V2Ray protocols.
              Your connection data is never stored on our servers. We implement robust security measures
              to protect your personal information from unauthorized access.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-4">4. How We Use Your Information</h2>
            <p className="mb-4">The limited information we collect is used to:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Authenticate your account via phone OTP</li>
              <li>Process your payments and provide service</li>
              <li>Send important service notifications</li>
              <li>Provide customer support when requested</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-4">5. Third-Party Services</h2>
            <p className="mb-4">We use the following third-party services:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li><strong>Text.lk</strong> - For OTP verification via SMS</li>
              <li><strong>Supabase</strong> - For secure database hosting</li>
            </ul>
            <p className="mt-4">These services have their own privacy policies that govern their handling of your data.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-4">6. Data Retention</h2>
            <p>
              We retain your account information only for as long as your account is active.
              Upon account deletion request, all personal data will be removed within 30 days.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-4">7. Your Rights</h2>
            <p className="mb-4">You have the right to:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Access your personal data</li>
              <li>Request correction of inaccurate data</li>
              <li>Request deletion of your account and data</li>
              <li>Withdraw consent at any time</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-4">8. Changes to This Policy</h2>
            <p>
              We may update this privacy policy from time to time. We will notify you of any significant
              changes via our website or through your registered contact information.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-4">9. Contact Us</h2>
            <p>
              For privacy-related inquiries or to exercise your rights, please contact us via
              WhatsApp or our WhatsApp Channel. Links are available on our homepage.
            </p>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/[0.05] py-8 px-4 mt-16">
        <div className="max-w-4xl mx-auto text-center text-sm text-white/30">
          © {new Date().getFullYear()} DragonForce. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
