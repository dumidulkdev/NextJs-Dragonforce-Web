"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Link from "next/link";
import Image from "next/image";
import {
  Shield,
  Zap,
  Globe,
  Lock,
  Server,
  Users,
  ArrowRight,
  ChevronDown,
  Check,
  Menu,
  X,
  Play,
  Sparkles,
  MousePointer,
  Mail,
  Phone,
  MessageCircle,
} from "lucide-react";

// Register GSAP plugins
if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hoveredCard, setHoveredCard] = useState<number | null>(null);
  const [activeModal, setActiveModal] = useState<"privacy" | "terms" | "contact" | null>(null);

  // Refs
  const containerRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const featuresRef = useRef<HTMLDivElement>(null);
  const pricingRef = useRef<HTMLDivElement>(null);
  const magneticRefs = useRef<(HTMLAnchorElement | null)[]>([]);

  // Magnetic button effect
  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLAnchorElement>, index: number) => {
    const btn = magneticRefs.current[index];
    if (!btn) return;

    const rect = btn.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;

    gsap.to(btn, {
      x: x * 0.3,
      y: y * 0.3,
      duration: 0.3,
      ease: "power2.out",
    });
  }, []);

  const handleMouseLeave = useCallback((index: number) => {
    const btn = magneticRefs.current[index];
    if (!btn) return;

    gsap.to(btn, {
      x: 0,
      y: 0,
      duration: 0.5,
      ease: "elastic.out(1, 0.3)",
    });
  }, []);

  // Hero animations
  useEffect(() => {
    const ctx = gsap.context(() => {
      // Hero entrance animation
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

      tl.from(".hero-badge", {
        y: 40,
        opacity: 0,
        duration: 1,
        delay: 0.2,
      })
        .from(
          ".hero-title span",
          {
            y: 120,
            opacity: 0,
            rotateX: -80,
            stagger: 0.08,
            duration: 1.2,
          },
          "-=0.8"
        )
        .from(
          ".hero-subtitle",
          {
            y: 40,
            opacity: 0,
            duration: 1,
          },
          "-=0.6"
        )
        .from(
          ".hero-cta",
          {
            y: 30,
            opacity: 0,
            stagger: 0.15,
            duration: 0.8,
          },
          "-=0.5"
        )
        .from(
          ".hero-scroll",
          {
            y: 20,
            opacity: 0,
            duration: 0.6,
          },
          "-=0.3"
        );

      // Floating orbs animation
      gsap.to(".float-orb", {
        y: -30,
        duration: 3,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        stagger: {
          each: 0.5,
          from: "random",
        },
      });

      // Parallax on scroll
      gsap.to(".hero-bg", {
        yPercent: 50,
        ease: "none",
        scrollTrigger: {
          trigger: heroRef.current,
          start: "top top",
          end: "bottom top",
          scrub: 1,
        },
      });
    }, heroRef);

    return () => ctx.revert();
  }, []);

  // Features animations
  useEffect(() => {
    const ctx = gsap.context(() => {
      // Section title
      gsap.from(".features-title", {
        y: 40,
        opacity: 0,
        duration: 0.8,
        ease: "power3.out",
        scrollTrigger: {
          trigger: ".features-title",
          start: "top 90%",
          toggleActions: "play none none none",
        },
      });

      // Feature cards with stagger - set initial visibility first
      gsap.set(".feature-card", { opacity: 1, y: 0 });

      gsap.from(".feature-card", {
        y: 60,
        opacity: 0,
        duration: 0.6,
        stagger: 0.1,
        ease: "power3.out",
        scrollTrigger: {
          trigger: featuresRef.current,
          start: "top 80%",
          toggleActions: "play none none none",
        },
      });
    }, featuresRef);

    return () => ctx.revert();
  }, []);

  // Pricing animations
  useEffect(() => {
    const ctx = gsap.context(() => {
      // Set initial state
      gsap.set(".pricing-card", { opacity: 1, y: 0 });

      // Animate on scroll
      gsap.from(".pricing-card", {
        y: 60,
        opacity: 0,
        duration: 0.8,
        stagger: 0.15,
        ease: "power3.out",
        scrollTrigger: {
          trigger: pricingRef.current,
          start: "top 80%",
          toggleActions: "play none none none",
        },
      });
    }, pricingRef);

    return () => ctx.revert();
  }, []);

  // Smooth scroll
  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
    setMobileMenuOpen(false);
  };

  const features = [
    {
      icon: Shield,
      title: "Unlimited Data",
      description: "No data caps or throttling. Use as much as you need",
      gradient: "from-emerald-500 to-teal-500",
    },
    {
      icon: Zap,
      title: "Blazing Fast Speeds",
      description: "Optimized servers deliver maximum performance",
      gradient: "from-yellow-500 to-orange-500",
    },
    {
      icon: Globe,
      title: "Global Access",
      description: "Connect to servers worldwide and access any content",
      gradient: "from-blue-500 to-purple-500",
    },
    {
      icon: Lock,
      title: "Zero-Log Policy",
      description: "We never store or track your online activities",
      gradient: "from-rose-500 to-pink-500",
    },
    {
      icon: Server,
      title: "Premium Servers",
      description: "Hand-picked servers optimized for Sri Lanka",
      gradient: "from-cyan-500 to-blue-500",
    },
    {
      icon: Users,
      title: "Multi-Device Support",
      description: "Protect all your devices with one subscription",
      gradient: "from-violet-500 to-purple-500",
    },
  ];

  const pricingPlans = [
    {
      name: "Starter",
      tier: "lowend",
      price: "2,500",
      period: "30 days",
      description: "Perfect for casual browsing",
      features: ["Standard servers", "50 Mbps speed", "4 devices", "Basic support", "All locations"],
      gradient: "from-slate-500 to-slate-600",
      popular: false,
    },
    {
      name: "Professional",
      tier: "highend",
      price: "5,500",
      period: "30 days",
      description: "Best for power users",
      features: [
        "Premium servers",
        "Unlimited speed",
        "6 devices",
        "Priority support",
        "Dedicated IP",
        "Gaming optimized",
      ],
      gradient: "from-emerald-500 to-teal-500",
      popular: true,
    },
    {
      name: "Torrent Pro",
      tier: "torrent",
      price: "3,500",
      period: "30 days",
      description: "Optimized for P2P",
      features: [
        "P2P servers",
        "Unlimited bandwidth",
        "2 devices",
        "24/7 support",
        "Torrent optimized",
      ],
      gradient: "from-orange-500 to-red-500",
      popular: false,
    },
  ];

  return (
    <div ref={containerRef} className="min-h-screen bg-[#050505] text-white selection:bg-emerald-500/30">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50">
        <div className="mx-4 my-4">
          <div className="max-w-7xl mx-auto bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] rounded-2xl">
            <div className="px-6 py-4 flex items-center justify-between">
              {/* Logo */}
              <Link href="/" className="flex items-center gap-3 group">
                <div className="relative w-10 h-10 rounded-xl overflow-hidden ring-2 ring-white/10 group-hover:ring-emerald-500/50 transition-all">
                  <Image src="/logo.png" alt="DragonForce" fill className="object-cover" />
                </div>
                <div className="hidden sm:block">
                  <span className="text-lg font-bold tracking-tight">DragonForce</span>
                  <span className="text-emerald-400 text-lg font-bold">.</span>
                </div>
              </Link>

              {/* Desktop Navigation */}
              <div className="hidden md:flex items-center gap-1">
                {["Features", "Pricing", "FAQ"].map((item) => (
                  <button
                    key={item}
                    onClick={() => scrollToSection(item.toLowerCase())}
                    className="px-4 py-2 text-sm text-white/60 hover:text-white hover:bg-white/5 rounded-lg transition-all"
                  >
                    {item}
                  </button>
                ))}
              </div>

              {/* Auth Buttons */}
              <div className="hidden md:flex items-center gap-3">
                <Link
                  href="/login"
                  className="px-5 py-2.5 text-sm font-medium text-white/70 hover:text-white transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  ref={(el) => { magneticRefs.current[0] = el; }}
                  href="/register"
                  onMouseMove={(e) => handleMouseMove(e, 0)}
                  onMouseLeave={() => handleMouseLeave(0)}
                  className="relative px-6 py-2.5 text-sm font-semibold overflow-hidden rounded-xl group"
                >
                  <span className="relative z-10">Get Started</span>
                  <div className="absolute inset-0 bg-gradient-to-r from-emerald-500 to-teal-400 transition-transform group-hover:scale-105" />
                </Link>
              </div>

              {/* Mobile Toggle */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden p-2 hover:bg-white/5 rounded-lg transition-colors"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>

            {/* Mobile Menu */}
            {mobileMenuOpen && (
              <div className="md:hidden border-t border-white/[0.08] px-6 py-4">
                <div className="space-y-2">
                  {["Features", "Pricing", "FAQ"].map((item) => (
                    <button
                      key={item}
                      onClick={() => scrollToSection(item.toLowerCase())}
                      className="block w-full text-left px-4 py-3 text-white/60 hover:text-white hover:bg-white/5 rounded-lg transition-all"
                    >
                      {item}
                    </button>
                  ))}
                </div>
                <div className="mt-4 pt-4 border-t border-white/[0.08] space-y-2">
                  <Link
                    href="/login"
                    className="block w-full text-center py-3 text-white/70 hover:text-white border border-white/10 rounded-xl transition-colors"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/register"
                    className="block w-full text-center py-3 bg-gradient-to-r from-emerald-500 to-teal-400 font-semibold rounded-xl"
                  >
                    Get Started
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section ref={heroRef} className="relative min-h-screen flex items-center justify-center overflow-hidden">
        {/* Background */}
        <div className="hero-bg absolute inset-0">
          {/* Gradient Orbs */}
          <div className="float-orb absolute top-1/4 left-1/4 w-[600px] h-[600px] bg-emerald-500/20 rounded-full blur-[150px]" />
          <div className="float-orb absolute bottom-1/3 right-1/4 w-[500px] h-[500px] bg-teal-500/15 rounded-full blur-[120px]" />
          <div className="float-orb absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-cyan-500/10 rounded-full blur-[180px]" />

          {/* Noise texture */}
          <div className="absolute inset-0 opacity-[0.015]" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E\")" }} />

          {/* Grid */}
          <div
            className="absolute inset-0 opacity-[0.03]"
            style={{
              backgroundImage: `
                linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px),
                linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)
              `,
              backgroundSize: "100px 100px",
            }}
          />
        </div>

        {/* Content */}
        <div className="relative z-10 max-w-6xl mx-auto px-4 pt-32 pb-20 text-center">
          {/* Badge */}
          <div className="hero-badge inline-flex items-center gap-2 px-4 py-2 bg-white/[0.03] border border-white/[0.08] rounded-full mb-8 backdrop-blur-sm">
            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
            <span className="text-sm text-white/60">🇱🇰 Trusted by 1K+ Sri Lankans</span>
          </div>

          {/* Title */}
          <h1 className="hero-title text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-bold tracking-tight mb-8">
            <span className="inline-block font-serif italic font-light">Experience</span>{" "}
            <span className="inline-block font-serif italic font-light">True</span>
            <br />
            <span className="inline-block bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 bg-clip-text text-transparent pb-2">
              Digital
            </span>{" "}
            <span className="inline-block bg-gradient-to-r from-cyan-400 via-teal-400 to-emerald-400 bg-clip-text text-transparent pb-2">
              Freedom
            </span>
          </h1>

          {/* Subtitle */}
          <p className="hero-subtitle text-lg sm:text-xl text-white/50 max-w-2xl mx-auto mb-12 leading-relaxed">
            Premium V2Ray VPN with military-grade encryption, blazing fast speeds,
            and servers optimized for Sri Lanka. No logs, no limits.
          </p>

          {/* CTA Buttons */}
          <div className="hero-cta flex flex-col sm:flex-row items-center justify-center gap-4 mb-20">
            <Link
              ref={(el) => { magneticRefs.current[1] = el; }}
              href="/register"
              onMouseMove={(e) => handleMouseMove(e, 1)}
              onMouseLeave={() => handleMouseLeave(1)}
              className="group relative px-10 py-4 text-lg font-semibold overflow-hidden rounded-2xl"
            >
              <span className="relative z-10 flex items-center justify-center gap-2">
                Unleash the Dragon
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </span>
              <div className="absolute inset-0 bg-gradient-to-r from-emerald-500 to-teal-400" />
              <div className="absolute inset-0 bg-gradient-to-r from-emerald-400 to-cyan-400 opacity-0 group-hover:opacity-100 transition-opacity" />
            </Link>
            <button
              onClick={() => scrollToSection("pricing")}
              className="group flex items-center justify-center gap-2 px-8 py-4 text-lg font-medium text-white/70 hover:text-white border border-white/10 hover:border-white/20 rounded-2xl transition-all"
            >
              <Play className="w-5 h-5" />
              View Pricing
            </button>
          </div>

          {/* Scroll indicator */}
          <div className="hero-scroll flex flex-col items-center gap-3">
            <MousePointer className="w-5 h-5 text-white/30 animate-bounce" />
            <span className="text-xs text-white/30 uppercase tracking-[0.2em]">Scroll</span>
          </div>
        </div>

        {/* Bottom gradient */}
        <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-[#050505] to-transparent" />
      </section>

      {/* Features Section */}
      <section ref={featuresRef} id="features" className="py-32 px-4">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="text-center mb-20">
            <h2 className="features-title text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight mb-6">
              Why{" "}
              <span className="bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">
                DragonForce
              </span>
            </h2>
            <p className="text-white/40 text-lg max-w-xl mx-auto">
              Experience premium VPN features designed for performance, privacy, and peace of mind
            </p>
          </div>

          {/* Features Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map((feature, index) => (
              <div
                key={index}
                className="feature-card group relative p-8 bg-white/[0.02] border border-white/[0.05] rounded-3xl hover:bg-white/[0.04] hover:border-white/[0.1] transition-all duration-500 cursor-default"
                onMouseEnter={() => setHoveredCard(index)}
                onMouseLeave={() => setHoveredCard(null)}
              >
                {/* Glow effect on hover */}
                <div
                  className={`absolute inset-0 bg-gradient-to-br ${feature.gradient} opacity-0 group-hover:opacity-5 rounded-3xl transition-opacity duration-500`}
                />

                {/* Icon */}
                <div
                  className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${feature.gradient} p-[1px] mb-6`}
                >
                  <div className="w-full h-full bg-[#0a0a0a] rounded-2xl flex items-center justify-center">
                    <feature.icon className="w-6 h-6 text-white/80" />
                  </div>
                </div>

                {/* Content */}
                <h3 className="text-xl font-semibold mb-3 text-white/90 group-hover:text-white transition-colors">
                  {feature.title}
                </h3>
                <p className="text-white/40 leading-relaxed group-hover:text-white/50 transition-colors">
                  {feature.description}
                </p>

                {/* Arrow indicator */}
                <div className="absolute bottom-8 right-8 opacity-0 group-hover:opacity-100 transition-opacity">
                  <ArrowRight className="w-5 h-5 text-white/20" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20 px-4 border-y border-white/[0.05]">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-4">
            {[
              { value: "1K+", label: "Active Users" },
              { value: "99.9%", label: "Uptime" },
              { value: "6", label: "Servers" },
              { value: "24/7", label: "Support" },
            ].map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-4xl sm:text-5xl font-bold mb-2 bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent">
                  {stat.value}
                </div>
                <div className="text-sm text-white/30 uppercase tracking-wider">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section ref={pricingRef} id="pricing" className="py-32 px-4">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="text-center mb-20">
            <h2 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight mb-6">
              Simple{" "}
              <span className="bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">
                Pricing
              </span>
            </h2>
            <p className="text-white/40 text-lg max-w-xl mx-auto">
              No hidden fees, no complicated tiers. Just straightforward pricing.
            </p>
          </div>

          {/* Pricing Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {pricingPlans.map((plan, index) => (
              <div
                key={index}
                className={`pricing-card relative p-8 rounded-3xl border transition-all duration-300 ${
                  plan.popular
                    ? "bg-gradient-to-b from-emerald-500/10 to-transparent border-emerald-500/30 scale-105 z-10"
                    : "bg-white/[0.02] border-white/[0.05] hover:border-white/[0.1]"
                }`}
              >
                {/* Popular badge */}
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1.5 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full text-sm font-semibold">
                    Most Popular
                  </div>
                )}

                {/* Plan info */}
                <div className="mb-6">
                  <h3 className="text-xl font-semibold mb-2">{plan.name}</h3>
                  <p className="text-sm text-white/40">{plan.description}</p>
                </div>

                {/* Price */}
                <div className="mb-8">
                  <div className="flex items-baseline gap-1">
                    <span className="text-white/40 text-sm">Rs.</span>
                    <span className="text-5xl font-bold">{plan.price}</span>
                  </div>
                  <span className="text-white/30 text-sm">/{plan.period}</span>
                </div>

                {/* Features */}
                <ul className="space-y-4 mb-8">
                  {plan.features.map((feature, fIndex) => (
                    <li key={fIndex} className="flex items-center gap-3">
                      <div className={`w-5 h-5 rounded-full bg-gradient-to-r ${plan.gradient} flex items-center justify-center flex-shrink-0`}>
                        <Check className="w-3 h-3 text-white" />
                      </div>
                      <span className="text-white/60 text-sm">{feature}</span>
                    </li>
                  ))}
                </ul>

                {/* CTA */}
                <Link
                  href="/register"
                  className={`block w-full py-4 text-center font-semibold rounded-xl transition-all ${
                    plan.popular
                      ? "bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400"
                      : "bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1]"
                  }`}
                >
                  Get Started
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-32 px-4">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl sm:text-5xl font-bold tracking-tight mb-6">
              Common{" "}
              <span className="bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">
                Questions
              </span>
            </h2>
          </div>

          <div className="space-y-3">
            {[
              {
                q: "What is V2Ray and how is it different?",
                a: "V2Ray is a next-generation VPN protocol that offers better performance, security, and ability to bypass restrictions compared to traditional VPN protocols like OpenVPN or WireGuard.",
              },
              {
                q: "How do I get my VPN configuration?",
                a: "After purchase, your V2Ray configuration will be instantly available in your dashboard. You can also receive it via email. Simply import it into any V2Ray client app.",
              },
              {
                q: "What payment methods are accepted?",
                a: "We accept bank transfers from all major Sri Lankan banks including Commercial Bank, Sampath, BOC, and others. Payment is verified within minutes.",
              },
              {
                q: "Can I use this on multiple devices?",
                a: "Yes! Depending on your plan, you can connect multiple devices simultaneously. Our Professional plan supports up to 6 devices, Starter plan supports 4 devices.",
              },
            ].map((faq, index) => (
              <details
                key={index}
                className="group p-6 bg-white/[0.02] border border-white/[0.05] rounded-2xl hover:bg-white/[0.03] hover:border-white/[0.08] transition-all cursor-pointer"
              >
                <summary className="flex items-center justify-between font-medium text-white/90 list-none">
                  {faq.q}
                  <ChevronDown className="w-5 h-5 text-white/30 group-open:rotate-180 transition-transform duration-300" />
                </summary>
                <p className="mt-4 text-white/50 leading-relaxed pr-8">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-32 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="relative p-12 sm:p-20 rounded-[40px] overflow-hidden text-center">
            {/* Background */}
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/20 via-teal-500/10 to-cyan-500/20" />
            <div className="absolute inset-0 backdrop-blur-3xl" />

            {/* Decorative elements */}
            <div className="absolute top-0 left-1/4 w-64 h-64 bg-emerald-500/20 rounded-full blur-[100px]" />
            <div className="absolute bottom-0 right-1/4 w-64 h-64 bg-teal-500/20 rounded-full blur-[100px]" />

            {/* Content */}
            <div className="relative z-10">
              <Sparkles className="w-10 h-10 text-emerald-400 mx-auto mb-6" />
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-6">
                Ready to Get Started?
              </h2>
              <p className="text-white/50 text-lg mb-10 max-w-xl mx-auto">
                Join thousands of satisfied users and experience true digital freedom today.
              </p>
              <Link
                ref={(el) => { magneticRefs.current[2] = el; }}
                href="/register"
                onMouseMove={(e) => handleMouseMove(e, 2)}
                onMouseLeave={() => handleMouseLeave(2)}
                className="inline-flex items-center gap-2 px-10 py-5 bg-white text-black font-semibold rounded-2xl hover:bg-white/90 transition-colors"
              >
                Get Started Now
                <ArrowRight className="w-5 h-5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.05] py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="relative w-8 h-8 rounded-lg overflow-hidden">
                <Image src="/logo.png" alt="DragonForce" fill className="object-cover" />
              </div>
              <span className="font-semibold text-white/80">DragonForce</span>
            </div>

            {/* Links */}
            <div className="flex items-center gap-8 text-sm text-white/40">
              <button onClick={() => setActiveModal("privacy")} className="hover:text-white transition-colors">Privacy</button>
              <button onClick={() => setActiveModal("terms")} className="hover:text-white transition-colors">Terms</button>
              <button onClick={() => setActiveModal("contact")} className="hover:text-white transition-colors">Contact</button>
            </div>

            {/* Copyright */}
            <div className="text-sm text-white/30">
              © {new Date().getFullYear()} DragonForce. All rights reserved.
            </div>
          </div>
        </div>
      </footer>

      {/* Privacy Policy Modal */}
      {activeModal === "privacy" && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setActiveModal(null)} />
          <div className="relative bg-[#0a0a0a] border border-white/10 rounded-3xl max-w-2xl w-full max-h-[80vh] overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-white/10">
              <h2 className="text-xl font-semibold">Privacy Policy</h2>
              <button onClick={() => setActiveModal(null)} className="p-2 hover:bg-white/10 rounded-lg transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto max-h-[60vh] space-y-4 text-white/70 text-sm leading-relaxed">
              <p><strong className="text-white">Last Updated:</strong> December 2025</p>

              <h3 className="text-white font-semibold mt-6">1. Information We Collect</h3>
              <p>We collect minimal information necessary to provide our VPN service:</p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>Phone number (for account authentication)</li>
                <li>Payment information (processed securely via bank transfer)</li>
                <li>Basic usage data (connection times, data usage for billing)</li>
              </ul>

              <h3 className="text-white font-semibold mt-6">2. No-Logs Policy</h3>
              <p>DragonForce operates under a strict no-logs policy. We do NOT track, collect, or store:</p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>Your browsing history</li>
                <li>Traffic destination or content</li>
                <li>DNS queries</li>
                <li>IP addresses assigned to you</li>
              </ul>

              <h3 className="text-white font-semibold mt-6">3. Data Security</h3>
              <p>All data transmitted through our VPN is encrypted using industry-standard V2Ray protocols. Your connection data is never stored on our servers.</p>

              <h3 className="text-white font-semibold mt-6">4. Third-Party Services</h3>
              <p>We use Text.lk for OTP verification. Their privacy policy applies to SMS delivery services.</p>

              <h3 className="text-white font-semibold mt-6">5. Contact</h3>
              <p>For privacy-related inquiries, contact us via WhatsApp or our WhatsApp Channel.</p>
            </div>
          </div>
        </div>
      )}

      {/* Terms of Service Modal */}
      {activeModal === "terms" && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setActiveModal(null)} />
          <div className="relative bg-[#0a0a0a] border border-white/10 rounded-3xl max-w-2xl w-full max-h-[80vh] overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-white/10">
              <h2 className="text-xl font-semibold">Terms of Service</h2>
              <button onClick={() => setActiveModal(null)} className="p-2 hover:bg-white/10 rounded-lg transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto max-h-[60vh] space-y-4 text-white/70 text-sm leading-relaxed">
              <p><strong className="text-white">Last Updated:</strong> December 2025</p>

              <h3 className="text-white font-semibold mt-6">1. Acceptance of Terms</h3>
              <p>By using DragonForce VPN, you agree to these terms. If you do not agree, please do not use our service.</p>

              <h3 className="text-white font-semibold mt-6">2. Service Description</h3>
              <p>DragonForce provides V2Ray VPN configurations for secure and private internet access. Service availability depends on your selected plan.</p>

              <h3 className="text-white font-semibold mt-6">3. Acceptable Use</h3>
              <p>You agree NOT to use our service for:</p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>Any illegal activities under Sri Lankan or international law</li>
                <li>Distributing malware or conducting cyber attacks</li>
                <li>Sending spam or unauthorized advertisements</li>
                <li>Infringing on intellectual property rights</li>
              </ul>

              <h3 className="text-white font-semibold mt-6">4. Payment Terms</h3>
              <p>All payments are processed via bank transfer in Sri Lankan Rupees (LKR). Configurations are delivered after payment verification.</p>

              <h3 className="text-white font-semibold mt-6">5. Service Availability</h3>
              <p>We strive for 99.9% uptime but do not guarantee uninterrupted service. Maintenance windows will be communicated in advance when possible.</p>

              <h3 className="text-white font-semibold mt-6">6. Account Termination</h3>
              <p>We reserve the right to terminate accounts that violate these terms without refund.</p>

              <h3 className="text-white font-semibold mt-6">7. Limitation of Liability</h3>
              <p>DragonForce is not liable for any damages arising from the use or inability to use our service.</p>
            </div>
          </div>
        </div>
      )}

      {/* Contact Modal */}
      {activeModal === "contact" && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setActiveModal(null)} />
          <div className="relative bg-[#0a0a0a] border border-white/10 rounded-3xl max-w-md w-full overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-white/10">
              <h2 className="text-xl font-semibold">Contact Us</h2>
              <button onClick={() => setActiveModal(null)} className="p-2 hover:bg-white/10 rounded-lg transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-white/60 text-sm">Get in touch with our support team. We typically respond within a few hours.</p>

              <a
                href="https://wa.me/94751267252"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-4 p-4 bg-white/[0.03] border border-white/10 rounded-2xl hover:bg-white/[0.06] hover:border-emerald-500/30 transition-all group"
              >
                <div className="w-12 h-12 rounded-xl bg-green-500/20 flex items-center justify-center">
                  <MessageCircle className="w-6 h-6 text-green-400" />
                </div>
                <div>
                  <div className="font-medium group-hover:text-emerald-400 transition-colors">WhatsApp</div>
                  <div className="text-sm text-white/40">Chat with us instantly</div>
                </div>
                <ArrowRight className="w-5 h-5 text-white/20 ml-auto group-hover:text-emerald-400 group-hover:translate-x-1 transition-all" />
              </a>

              <a
                href="https://whatsapp.com/channel/0029Vaa2KYqEquiOtR26Zc3y"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-4 p-4 bg-white/[0.03] border border-white/10 rounded-2xl hover:bg-white/[0.06] hover:border-green-500/30 transition-all group"
              >
                <div className="w-12 h-12 rounded-xl bg-green-500/20 flex items-center justify-center">
                  <Users className="w-6 h-6 text-green-400" />
                </div>
                <div>
                  <div className="font-medium group-hover:text-green-400 transition-colors">WhatsApp Channel</div>
                  <div className="text-sm text-white/40">Join for updates</div>
                </div>
                <ArrowRight className="w-5 h-5 text-white/20 ml-auto group-hover:text-green-400 group-hover:translate-x-1 transition-all" />
              </a>

              <a
                href="mailto:nativelkvpn@gmail.com"
                className="flex items-center gap-4 p-4 bg-white/[0.03] border border-white/10 rounded-2xl hover:bg-white/[0.06] hover:border-purple-500/30 transition-all group"
              >
                <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center">
                  <Mail className="w-6 h-6 text-purple-400" />
                </div>
                <div>
                  <div className="font-medium group-hover:text-purple-400 transition-colors">Email</div>
                  <div className="text-sm text-white/40">nativelkvpn@gmail.com</div>
                </div>
                <ArrowRight className="w-5 h-5 text-white/20 ml-auto group-hover:text-purple-400 group-hover:translate-x-1 transition-all" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
