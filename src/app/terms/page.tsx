"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";

export default function TermsOfServicePage() {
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
        <h1 className="text-4xl font-bold mb-2">Terms of Service</h1>
        <p className="text-white/40 mb-12">Last Updated: December 2025</p>

        <div className="space-y-8 text-white/70 leading-relaxed">
          <section>
            <h2 className="text-xl font-semibold text-white mb-4">1. Acceptance of Terms</h2>
            <p>
              By accessing and using DragonForce VPN services, you accept and agree to be bound by
              these Terms of Service. If you do not agree to these terms, please do not use our service.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-4">2. Service Description</h2>
            <p>
              DragonForce provides V2Ray VPN configurations for secure and private internet access.
              Service availability, speed, and features depend on your selected subscription plan.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-4">3. Account Registration</h2>
            <p className="mb-4">To use our service, you must:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Provide a valid Sri Lankan phone number (+94)</li>
              <li>Complete phone verification via OTP</li>
              <li>Be at least 18 years old or have parental consent</li>
              <li>Provide accurate and complete information</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-4">4. Acceptable Use Policy</h2>
            <p className="mb-4">You agree NOT to use our service for:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Any illegal activities under Sri Lankan or international law</li>
              <li>Distributing malware, viruses, or conducting cyber attacks</li>
              <li>Sending spam or unauthorized advertisements</li>
              <li>Infringing on intellectual property rights</li>
              <li>Harassment, abuse, or threatening behavior</li>
              <li>Attempting to breach or test our security systems</li>
              <li>Reselling or sharing your VPN configuration with others</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-4">5. Payment Terms</h2>
            <p className="mb-4">
              All payments are processed via bank transfer in Sri Lankan Rupees (LKR).
              VPN configurations are delivered after payment verification, which typically
              takes a few minutes during business hours.
            </p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>All prices are displayed in LKR</li>
              <li>Subscription periods begin from configuration delivery</li>
              <li>No automatic renewals - you must manually repurchase</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-4">6. Refund Policy</h2>
            <p>
              Due to the nature of digital services, refunds are generally not provided once
              a VPN configuration has been delivered. However, if you experience technical
              issues that we cannot resolve, please contact support to discuss your situation.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-4">7. Service Availability</h2>
            <p>
              We strive for 99.9% uptime but do not guarantee uninterrupted service.
              Scheduled maintenance will be communicated in advance when possible.
              We are not responsible for downtime caused by factors outside our control.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-4">8. Account Termination</h2>
            <p className="mb-4">We reserve the right to terminate or suspend your account if you:</p>
            <ul className="list-disc list-inside space-y-2 ml-4">
              <li>Violate these Terms of Service</li>
              <li>Engage in fraudulent payment activities</li>
              <li>Use the service for illegal purposes</li>
              <li>Abuse our support team or other users</li>
            </ul>
            <p className="mt-4">Terminated accounts are not eligible for refunds.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-4">9. Limitation of Liability</h2>
            <p>
              DragonForce is not liable for any direct, indirect, incidental, or consequential
              damages arising from the use or inability to use our service. This includes but
              is not limited to loss of data, revenue, or profits.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-4">10. Changes to Terms</h2>
            <p>
              We may update these Terms of Service at any time. Continued use of the service
              after changes constitutes acceptance of the new terms. We will notify users of
              significant changes through our website.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-4">11. Governing Law</h2>
            <p>
              These terms are governed by the laws of Sri Lanka. Any disputes will be
              resolved under Sri Lankan jurisdiction.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-white mb-4">12. Contact</h2>
            <p>
              For questions about these Terms of Service, please contact us via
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
