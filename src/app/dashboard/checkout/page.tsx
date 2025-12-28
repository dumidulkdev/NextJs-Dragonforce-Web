"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  Package,
  Server,
  Minus,
  Plus,
  Tag,
  CheckCircle,
  XCircle,
  Upload,
  Loader2,
  Copy,
  CreditCard,
  Shield,
  Zap,
  Crown,
  AlertCircle,
  FileImage,
  Gamepad2,
  Gauge,
  MonitorSmartphone,
  HardDrive,
  Download,
  Wifi,
  Info,
  Building2,
} from "lucide-react";
import toast from "react-hot-toast";

// Sri Lankan ISPs with logos
const ISP_CONFIG: Record<string, { name: string; logo: string; color: string }> = {
  dialog: { name: "Dialog", logo: "/isps/dialog.png", color: "#ED1C24" },
  mobitel: { name: "Mobitel", logo: "/isps/mobitel.png", color: "#00A651" },
  slt: { name: "SLT", logo: "/isps/slt.png", color: "#003087" },
  hutch: { name: "Hutch", logo: "/isps/hutch.png", color: "#FF6600" },
  airtel: { name: "Airtel", logo: "/isps/airtel.png", color: "#E40000" },
};

interface PackageData {
  id: string;
  name: string;
  description: string | null;
  price: number;
  duration_days: number;
  data_limit_gb: number | null;
  server_access: number | null;
  features: string[];
  isp: string | null;
}

interface ServerData {
  id: string;
  name: string;
  location: string;
  country_code: string;
  flag: string;
  status: string;
  server_tier: "lowend" | "highend" | "torrent";
  is_premium: boolean;
}

interface BankAccount {
  id: string;
  bank_name: string;
  account_name: string;
  account_number: string;
  branch: string | null;
  swift_code: string | null;
}

interface PromoValidation {
  valid: boolean;
  discount_percentage: number;
  duration_override_days?: number;
  benefit_type?: string;
  message: string;
}

const HIGHEND_FEE = 3000; // LKR - Includes torrent config
const TORRENT_FEE = 3500; // LKR - Standalone torrent config

// Server tier features
const TIER_FEATURES = {
  highend: [
    { icon: HardDrive, text: "1 Year Unlimited Data" },
    { icon: Gamepad2, text: "Gaming Working" },
    { icon: Crown, text: "For High-End Users" },
    { icon: Download, text: "Monthly 8TB - 16TB" },
    { icon: MonitorSmartphone, text: "6 Devices Can Connect" },
    { icon: CreditCard, text: "One Time Payment" },
    { icon: Gamepad2, text: "Special Config for Gaming" },
    { icon: Gauge, text: "Low Latency" },
    { icon: Download, text: "Torrent Config Included" },
    { icon: Shield, text: "2 Backup Configs" },
    { icon: Tag, text: "Lowest Price at the Market" },
    { icon: Wifi, text: "High Speed Net" },
  ],
  torrent: [
    { icon: Download, text: "Torrent Support Only" },
    { icon: HardDrive, text: "1 Year Unlimited Data" },
    { icon: MonitorSmartphone, text: "4 Devices Can Connect" },
    { icon: CreditCard, text: "One Time Payment" },
    { icon: Wifi, text: "Optimized for P2P" },
  ],
  lowend: [
    { icon: HardDrive, text: "1 Year Unlimited Data" },
    { icon: Crown, text: "For Low-End Users" },
    { icon: Download, text: "Monthly 4TB - 6TB" },
    { icon: MonitorSmartphone, text: "4 Devices Can Connect" },
    { icon: CreditCard, text: "One Time Payment" },
    { icon: Tag, text: "Lowest Price at the Market" },
    { icon: Gauge, text: "Speed Lower than High-End" },
  ],
};

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const packageId = searchParams.get("package");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [packageData, setPackageData] = useState<PackageData | null>(null);
  const [servers, setServers] = useState<ServerData[]>([]);
  const [banks, setBanks] = useState<BankAccount[]>([]);
  const [showTierInfo, setShowTierInfo] = useState(false);

  // Form state
  const [quantity, setQuantity] = useState(1);
  const [selectedServer, setSelectedServer] = useState<string>("");
  const [promoCode, setPromoCode] = useState("");
  const [promoValidation, setPromoValidation] = useState<PromoValidation | null>(null);
  const [validatingPromo, setValidatingPromo] = useState(false);
  const [verificationToken] = useState(() => {
    // Generate random 6-digit token
    return Math.floor(100000 + Math.random() * 900000).toString();
  });
  const [paymentSlip, setPaymentSlip] = useState<File | null>(null);
  const [paymentSlipPreview, setPaymentSlipPreview] = useState<string | null>(null);

  // Handle server selection - reset promo validation when server changes
  const handleServerSelect = (serverId: string) => {
    setSelectedServer(serverId);
    // Reset promo validation when server changes (tier restriction may differ)
    if (promoValidation?.valid) {
      setPromoValidation(null);
      setPromoCode("");
    }
  };

  // Fetch package, servers and banks
  useEffect(() => {
    if (!packageId) {
      toast.error("No package selected");
      router.push("/dashboard/packages");
      return;
    }

    const fetchData = async () => {
      try {
        // Fetch package
        const pkgRes = await fetch(`/api/packages/${packageId}`);
        if (!pkgRes.ok) throw new Error("Package not found");
        const pkgData = await pkgRes.json();
        setPackageData(pkgData.package);

        // Fetch servers
        const serverRes = await fetch("/api/servers");
        const serverData = await serverRes.json();
        // Filter only online servers
        const onlineServers = (serverData.servers || []).filter(
          (s: ServerData) => s.status === "online"
        );
        setServers(onlineServers);

        // Fetch banks
        const bankRes = await fetch("/api/banks");
        const bankData = await bankRes.json();
        setBanks(bankData.banks || []);
      } catch (error) {
        console.error(error);
        toast.error("Failed to load checkout data");
        router.push("/dashboard/packages");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [packageId, router]);

  // Validate promo code
  const validatePromoCode = useCallback(async (serverTierToValidate?: string) => {
    if (!promoCode.trim()) {
      setPromoValidation(null);
      return;
    }

    setValidatingPromo(true);
    try {
      const res = await fetch("/api/checkout/validate-promo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          promoCode: promoCode.trim(),
          serverTier: serverTierToValidate
        }),
      });
      const data = await res.json();
      setPromoValidation(data);
      if (data.valid) {
        if (data.benefit_type === "two_year_validity") {
          toast.success("Promo applied: 2-year validity for 1-year price");
        } else {
          toast.success(`${data.discount_percentage}% discount applied!`);
        }
      } else {
        toast.error(data.message || "Invalid promo code");
      }
    } catch {
      toast.error("Failed to validate promo code");
      setPromoValidation(null);
    } finally {
      setValidatingPromo(false);
    }
  }, [promoCode]);

  // Handle file upload
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
    if (!allowedTypes.includes(file.type)) {
      toast.error("Please upload a JPG, PNG, WebP, or PDF file");
      return;
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      toast.error("File size must be less than 5MB");
      return;
    }

    setPaymentSlip(file);

    // Create preview for images
    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = (e) => setPaymentSlipPreview(e.target?.result as string);
      reader.readAsDataURL(file);
    } else {
      setPaymentSlipPreview(null);
    }
  };

  // Calculate prices
  const selectedServerData = servers.find((s) => s.id === selectedServer);
  const isHighendServer = selectedServerData?.server_tier === "highend";
  const isTorrentServer = selectedServerData?.server_tier === "torrent";

  const unitPrice = packageData?.price || 0;

  // Torrent is FLAT Rs. 3,500 per config (no base price)
  // Highend is base price + Rs. 3,000
  // Lowend is just base price
  const subtotal = isTorrentServer ? 0 : unitPrice * quantity;
  const tierFee = isTorrentServer
    ? TORRENT_FEE * quantity  // Flat torrent price
    : isHighendServer
      ? HIGHEND_FEE * quantity
      : 0;
  const discountPercentage = promoValidation?.valid && promoValidation.benefit_type !== "two_year_validity"
    ? promoValidation.discount_percentage
    : 0;
  const discountAmount = (subtotal + tierFee) * (discountPercentage / 100);
  const totalPrice = subtotal + tierFee - discountAmount;

  // Handle submit
  const handleSubmit = async () => {
    if (!selectedServer) {
      toast.error("Please select a server");
      return;
    }
    if (!paymentSlip) {
      toast.error("Please upload your payment slip");
      return;
    }

    setSubmitting(true);
    try {
      // Create form data for file upload
      const formData = new FormData();
      formData.append("packageId", packageId!);
      formData.append("serverId", selectedServer);
      formData.append("quantity", quantity.toString());
      formData.append("unitPrice", unitPrice.toString());
      formData.append("tierFee", tierFee.toString());
      formData.append("serverTier", selectedServerData?.server_tier || "lowend");
      formData.append("discountAmount", discountAmount.toString());
      formData.append("discountPercentage", discountPercentage.toString());
      formData.append("totalPrice", totalPrice.toString());
      formData.append("verificationToken", verificationToken);
      formData.append("paymentSlip", paymentSlip);
      if (promoValidation?.valid && promoCode) {
        formData.append("promoCode", promoCode);
        if (promoValidation.duration_override_days) {
          formData.append("durationOverrideDays", promoValidation.duration_override_days.toString());
        }
        if (promoValidation.benefit_type) {
          formData.append("benefitType", promoValidation.benefit_type);
        }
      }

      const res = await fetch("/api/checkout/submit", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit order");

      // Show success and redirect
      toast.success("Order submitted successfully! We will process it shortly.");
      router.push("/dashboard/history");
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : "Failed to submit order");
    } finally {
      setSubmitting(false);
    }
  };

  // Copy to clipboard
  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied!`);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
      </div>
    );
  }

  if (!packageData) {
    return null;
  }

  // Separate servers by tier
  const highendServers = servers.filter((s) => s.server_tier === "highend");
  const lowendServers = servers.filter((s) => s.server_tier === "lowend");
  const torrentServers = servers.filter((s) => s.server_tier === "torrent");

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          href="/dashboard/packages"
          className="p-2 rounded-xl bg-white/5 hover:bg-white/10 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Checkout</h1>
          <p className="text-gray-400">Complete your purchase</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Package Info */}
          <div className="glass rounded-2xl p-6">
            <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
              <Package className="w-5 h-5 text-emerald-400" />
              Selected Package
            </h2>
            <div className="flex flex-col sm:flex-row items-start gap-4">
              {/* ISP Logo or Default Icon */}
              {packageData.isp && ISP_CONFIG[packageData.isp] ? (
                <div
                  className="w-14 h-14 rounded-xl flex items-center justify-center flex-shrink-0 bg-white/10 p-2"
                  style={{ borderColor: ISP_CONFIG[packageData.isp].color, borderWidth: 2 }}
                >
                  <Image
                    src={ISP_CONFIG[packageData.isp].logo}
                    alt={ISP_CONFIG[packageData.isp].name}
                    width={40}
                    height={40}
                    className="object-contain"
                  />
                </div>
              ) : (
                <div className="w-14 h-14 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 flex items-center justify-center flex-shrink-0">
                  <Zap className="w-7 h-7 text-white" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <h3 className="text-xl font-bold">{packageData.name}</h3>
                <p className="text-gray-400 text-sm mt-1">{packageData.description}</p>
                <div className="flex flex-wrap gap-2 mt-3">
                  <span className="px-3 py-1.5 rounded-full bg-emerald-500/20 text-emerald-400 text-sm font-medium">
                    {packageData.duration_days} Days
                  </span>
                  <span className="px-3 py-1.5 rounded-full bg-blue-500/20 text-blue-400 text-sm font-medium">
                    {packageData.data_limit_gb ? `${packageData.data_limit_gb} GB` : "Unlimited"}
                  </span>
                </div>
              </div>
              <div className="text-left sm:text-right flex-shrink-0">
                <p className="text-3xl font-bold text-emerald-400">
                  Rs. {unitPrice.toLocaleString()}
                </p>
                <p className="text-gray-400 text-sm">per package</p>
              </div>
            </div>

            {/* Quantity */}
            <div className="mt-6 flex items-center justify-between p-4 bg-white/5 rounded-xl">
              <span className="text-gray-300 font-medium">Quantity</span>
              <div className="flex items-center gap-4">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                >
                  <Minus className="w-5 h-5" />
                </button>
                <span className="w-12 text-center text-2xl font-bold">{quantity}</span>
                <button
                  onClick={() => setQuantity(Math.min(10, quantity + 1))}
                  className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>

          {/* Server Tier Comparison */}
          <div className="glass rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Info className="w-5 h-5 text-cyan-400" />
                Server Tier Comparison
              </h2>
              <button
                onClick={() => setShowTierInfo(!showTierInfo)}
                className="text-sm text-cyan-400 hover:text-cyan-300"
              >
                {showTierInfo ? "Hide Details" : "Show Details"}
              </button>
            </div>

            {showTierInfo && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                {/* High-End Features */}
                <div className="p-4 rounded-xl bg-gradient-to-br from-yellow-500/10 to-orange-500/10 border border-yellow-500/30">
                  <div className="flex items-center gap-2 mb-4">
                    <Crown className="w-5 h-5 text-yellow-400" />
                    <h3 className="font-semibold text-yellow-400">High-End</h3>
                    <span className="ml-auto text-xs text-yellow-400">+Rs. 3,000</span>
                  </div>
                  <ul className="space-y-2">
                    {TIER_FEATURES.highend.map((feature, idx) => (
                      <li key={idx} className="flex items-center gap-2 text-sm text-gray-300">
                        <feature.icon className="w-4 h-4 text-yellow-400 flex-shrink-0" />
                        <span>{feature.text}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Torrent Features */}
                <div className="p-4 rounded-xl bg-gradient-to-br from-orange-500/10 to-red-500/10 border border-orange-500/30">
                  <div className="flex items-center gap-2 mb-4">
                    <Download className="w-5 h-5 text-orange-400" />
                    <h3 className="font-semibold text-orange-400">Torrent</h3>
                    <span className="ml-auto text-xs text-orange-400">Rs. 3,500</span>
                  </div>
                  <ul className="space-y-2">
                    {TIER_FEATURES.torrent.map((feature, idx) => (
                      <li key={idx} className="flex items-center gap-2 text-sm text-gray-300">
                        <feature.icon className="w-4 h-4 text-orange-400 flex-shrink-0" />
                        <span>{feature.text}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Low-End Features */}
                <div className="p-4 rounded-xl bg-gradient-to-br from-gray-500/10 to-slate-500/10 border border-gray-600">
                  <div className="flex items-center gap-2 mb-4">
                    <Server className="w-5 h-5 text-gray-400" />
                    <h3 className="font-semibold text-gray-300">Standard</h3>
                    <span className="ml-auto text-xs text-gray-400">Base Price</span>
                  </div>
                  <ul className="space-y-2">
                    {TIER_FEATURES.lowend.map((feature, idx) => (
                      <li key={idx} className="flex items-center gap-2 text-sm text-gray-400">
                        <feature.icon className="w-4 h-4 text-gray-500 flex-shrink-0" />
                        <span>{feature.text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* Quick comparison banner */}
            {!showTierInfo && (
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1 p-3 rounded-xl bg-yellow-500/10 border border-yellow-500/30 text-center">
                  <Crown className="w-5 h-5 text-yellow-400 mx-auto mb-1" />
                  <p className="text-yellow-400 font-medium text-sm">High-End</p>
                  <p className="text-xs text-gray-400">Gaming, 6 devices, Torrent incl.</p>
                </div>
                <div className="flex-1 p-3 rounded-xl bg-orange-500/10 border border-orange-500/30 text-center">
                  <Download className="w-5 h-5 text-orange-400 mx-auto mb-1" />
                  <p className="text-orange-400 font-medium text-sm">Torrent</p>
                  <p className="text-xs text-gray-400">P2P optimized, High speed</p>
                </div>
                <div className="flex-1 p-3 rounded-xl bg-gray-500/10 border border-gray-600 text-center">
                  <Server className="w-5 h-5 text-gray-400 mx-auto mb-1" />
                  <p className="text-gray-300 font-medium text-sm">Standard</p>
                  <p className="text-xs text-gray-400">Basic usage, 4 devices</p>
                </div>
              </div>
            )}
          </div>

          {/* Server Selection */}
          <div className="glass rounded-2xl p-6">
            <h2 className="text-lg font-semibold flex items-center gap-2 mb-2">
              <Server className="w-5 h-5 text-blue-400" />
              Select Server
            </h2>
            <p className="text-gray-400 text-sm mb-6">
              Choose a server location for your VPN configuration
            </p>

            {/* High-End Servers */}
            {highendServers.length > 0 && (
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-3">
                  <Crown className="w-4 h-4 text-yellow-400" />
                  <h3 className="text-sm font-medium text-yellow-400">High-End Servers</h3>
                  <span className="text-xs text-yellow-400/70">+Rs. {HIGHEND_FEE.toLocaleString()}/pkg</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {highendServers.map((server) => (
                    <button
                      key={server.id}
                      onClick={() => handleServerSelect(server.id)}
                      className={`p-4 rounded-xl border-2 transition-all text-left ${
                        selectedServer === server.id
                          ? "border-yellow-500 bg-yellow-500/10"
                          : "border-yellow-500/30 bg-yellow-500/5 hover:border-yellow-500/50"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-3xl">{server.flag}</span>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{server.name}</p>
                          <p className="text-gray-400 text-sm truncate">{server.location}</p>
                        </div>
                        {selectedServer === server.id && (
                          <CheckCircle className="w-5 h-5 text-yellow-400 flex-shrink-0" />
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Low-End Servers */}
            {lowendServers.length > 0 && (
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-3">
                  <Server className="w-4 h-4 text-gray-400" />
                  <h3 className="text-sm font-medium text-gray-400">Standard Servers</h3>
                  <span className="text-xs text-gray-500">Base price</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {lowendServers.map((server) => (
                    <button
                      key={server.id}
                      onClick={() => handleServerSelect(server.id)}
                      className={`p-4 rounded-xl border-2 transition-all text-left ${
                        selectedServer === server.id
                          ? "border-emerald-500 bg-emerald-500/10"
                          : "border-gray-700 bg-white/5 hover:border-gray-600"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-3xl">{server.flag}</span>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{server.name}</p>
                          <p className="text-gray-400 text-sm truncate">{server.location}</p>
                        </div>
                        {selectedServer === server.id && (
                          <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Torrent Servers */}
            {torrentServers.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Download className="w-4 h-4 text-orange-400" />
                  <h3 className="text-sm font-medium text-orange-400">Torrent Servers</h3>
                  <span className="text-xs text-orange-400/70">Rs. {TORRENT_FEE.toLocaleString()}/pkg</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {torrentServers.map((server) => (
                    <button
                      key={server.id}
                      onClick={() => handleServerSelect(server.id)}
                      className={`p-4 rounded-xl border-2 transition-all text-left ${
                        selectedServer === server.id
                          ? "border-orange-500 bg-orange-500/10"
                          : "border-orange-500/30 bg-orange-500/5 hover:border-orange-500/50"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-3xl">{server.flag}</span>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{server.name}</p>
                          <p className="text-gray-400 text-sm truncate">{server.location}</p>
                        </div>
                        {selectedServer === server.id && (
                          <CheckCircle className="w-5 h-5 text-orange-400 flex-shrink-0" />
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {servers.length === 0 && (
              <p className="text-center text-gray-400 py-8">No servers available</p>
            )}
          </div>

          {/* Promo Code */}
          <div className="glass rounded-2xl p-6">
            <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
              <Tag className="w-5 h-5 text-purple-400" />
              Promo Code
            </h2>
            <div className="flex gap-3">
              <div className="flex-1 relative">
                <input
                  type="text"
                  value={promoCode}
                  onChange={(e) => {
                    setPromoCode(e.target.value.toUpperCase());
                    setPromoValidation(null);
                  }}
                  placeholder="Enter promo code"
                  className="w-full px-4 py-3 bg-white/5 border border-gray-700 rounded-xl focus:outline-none focus:border-emerald-500 text-lg"
                />
                {promoValidation && (
                  <div className="absolute right-4 top-1/2 -translate-y-1/2">
                    {promoValidation.valid ? (
                      <CheckCircle className="w-5 h-5 text-green-400" />
                    ) : (
                      <XCircle className="w-5 h-5 text-red-400" />
                    )}
                  </div>
                )}
              </div>
              <button
                onClick={() => validatePromoCode(selectedServerData?.server_tier)}
                disabled={!promoCode.trim() || validatingPromo || !selectedServer}
                className="px-8 py-3 rounded-xl bg-purple-500/20 text-purple-400 hover:bg-purple-500/30 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
              >
                {validatingPromo ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  "Apply"
                )}
              </button>
            </div>
            {!selectedServer && promoCode.trim() && (
              <p className="text-yellow-400 text-sm mt-2">
                Please select a server first to validate this promo code
              </p>
            )}
            {promoValidation?.valid && (
              <p className="text-green-400 text-sm mt-3 flex items-center gap-2">
                <CheckCircle className="w-4 h-4" />
                {promoValidation.benefit_type === "two_year_validity"
                  ? "🎉 Promo applied: 2-year validity for the 1-year price"
                  : `🎉 ${promoValidation.discount_percentage}% discount applied!`}
              </p>
            )}
          </div>

          {/* Bank Details & Verification Token */}
          <div className="glass rounded-2xl p-6">
            <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
              <CreditCard className="w-5 h-5 text-emerald-400" />
              Payment Details
            </h2>

            {/* Verification Token */}
            <div className="p-4 sm:p-5 bg-yellow-500/10 border border-yellow-500/30 rounded-xl mb-6">
              <div className="flex items-start gap-3 sm:gap-4">
                <AlertCircle className="w-5 h-5 sm:w-6 sm:h-6 text-yellow-400 flex-shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="text-yellow-400 font-semibold text-base sm:text-lg">Important!</p>
                  <p className="text-gray-300 text-sm sm:text-base mt-1">
                    When making the bank transfer, include this verification token in the &quot;Note&quot; or &quot;Reference&quot; field:
                  </p>
                  <div className="flex items-center gap-2 sm:gap-4 mt-4">
                    <span className="text-xl sm:text-3xl font-mono font-bold tracking-widest sm:tracking-[0.3em] text-yellow-400 bg-yellow-500/20 px-3 sm:px-6 py-2 sm:py-3 rounded-xl">
                      {verificationToken}
                    </span>
                    <button
                      onClick={() => copyToClipboard(verificationToken, "Token")}
                      className="p-2 sm:p-3 rounded-xl bg-white/10 hover:bg-white/20 transition-colors flex-shrink-0"
                    >
                      <Copy className="w-4 h-4 sm:w-5 sm:h-5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Bank Details */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-gray-400 flex items-center gap-2">
                <Building2 className="w-4 h-4" />
                Bank Transfer Details
              </h3>

              {banks.length === 0 ? (
                <p className="text-gray-500 text-center py-4">No bank accounts available</p>
              ) : (
                <div className="space-y-4">
                  {banks.map((bank) => (
                    <div key={bank.id} className="p-4 bg-white/5 rounded-xl border border-gray-700">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-semibold text-emerald-400">{bank.bank_name}</h4>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <p className="text-gray-400 text-xs mb-1">Account Name</p>
                          <p className="font-medium">{bank.account_name}</p>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="min-w-0 flex-1">
                            <p className="text-gray-400 text-xs mb-1">Account Number</p>
                            <p className="font-medium font-mono truncate">{bank.account_number}</p>
                          </div>
                          <button
                            onClick={() => copyToClipboard(bank.account_number, "Account number")}
                            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors flex-shrink-0 ml-2"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                        </div>
                        {bank.branch && (
                          <div>
                            <p className="text-gray-400 text-xs mb-1">Branch</p>
                            <p className="font-medium">{bank.branch}</p>
                          </div>
                        )}
                        {bank.swift_code && (
                          <div>
                            <p className="text-gray-400 text-xs mb-1">Swift Code</p>
                            <p className="font-medium font-mono">{bank.swift_code}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Payment Slip Upload */}
          <div className="glass rounded-2xl p-6">
            <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
              <FileImage className="w-5 h-5 text-pink-400" />
              Upload Payment Slip
            </h2>
            <p className="text-gray-400 text-sm mb-4">
              Upload a screenshot or PDF of your payment confirmation
            </p>

            <div className="relative">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
              <div
                className={`border-2 border-dashed rounded-xl p-10 text-center transition-colors ${
                  paymentSlip ? "border-emerald-500 bg-emerald-500/10" : "border-gray-700 hover:border-gray-600"
                }`}
              >
                {paymentSlipPreview ? (
                  <div className="space-y-4 w-full overflow-hidden">
                    <img
                      src={paymentSlipPreview}
                      alt="Payment slip preview"
                      className="max-h-64 mx-auto rounded-lg"
                    />
                    <p className="text-emerald-400 flex items-center justify-center gap-2 px-4">
                      <CheckCircle className="w-5 h-5 flex-shrink-0" />
                      <span className="truncate max-w-[200px] sm:max-w-[300px]">{paymentSlip?.name}</span>
                    </p>
                  </div>
                ) : paymentSlip ? (
                  <div className="space-y-4 w-full overflow-hidden">
                    <div className="w-20 h-20 mx-auto bg-emerald-500/20 rounded-xl flex items-center justify-center">
                      <FileImage className="w-10 h-10 text-emerald-400" />
                    </div>
                    <p className="text-emerald-400 flex items-center justify-center gap-2 px-4">
                      <CheckCircle className="w-5 h-5 flex-shrink-0" />
                      <span className="truncate max-w-[200px] sm:max-w-[300px]">{paymentSlip.name}</span>
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="w-20 h-20 mx-auto bg-white/10 rounded-xl flex items-center justify-center">
                      <Upload className="w-10 h-10 text-gray-400" />
                    </div>
                    <div>
                      <p className="text-gray-300 text-lg">Drop your file here or click to browse</p>
                      <p className="text-gray-500">JPG, PNG, WebP, or PDF (max 5MB)</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Order Summary Sidebar */}
        <div className="lg:col-span-1">
          <div className="glass rounded-2xl p-6 sticky top-24">
            <h2 className="text-lg font-semibold flex items-center gap-2 mb-6">
              <Shield className="w-5 h-5 text-emerald-400" />
              Order Summary
            </h2>

            <div className="space-y-4 mb-6">
              {!isTorrentServer && (
                <div className="flex justify-between">
                  <span className="text-gray-400">Package ({quantity}x)</span>
                  <span className="font-medium">Rs. {subtotal.toLocaleString()}</span>
                </div>
              )}

              {isHighendServer && (
                <div className="flex justify-between">
                  <span className="text-yellow-400 flex items-center gap-1">
                    <Crown className="w-4 h-4" />
                    High-End Fee (incl. Torrent)
                  </span>
                  <span className="text-yellow-400 font-medium">+ Rs. {tierFee.toLocaleString()}</span>
                </div>
              )}

              {isTorrentServer && (
                <div className="flex justify-between">
                  <span className="text-orange-400 flex items-center gap-1">
                    <Download className="w-4 h-4" />
                    Torrent Server ({quantity}x)
                  </span>
                  <span className="text-orange-400 font-medium">Rs. {tierFee.toLocaleString()}</span>
                </div>
              )}

              {discountAmount > 0 && (
                <div className="flex justify-between">
                  <span className="text-green-400">Discount ({discountPercentage}%)</span>
                  <span className="text-green-400 font-medium">- Rs. {discountAmount.toLocaleString()}</span>
                </div>
              )}

              <div className="border-t border-gray-700 pt-4">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-lg">Total</span>
                  <span className="text-3xl font-bold text-emerald-400">
                    Rs. {totalPrice.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Selected Server Info */}
            {selectedServerData && (
              <div className="p-4 bg-white/5 rounded-xl mb-6">
                <p className="text-gray-400 text-xs mb-2">Selected Server</p>
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{selectedServerData.flag}</span>
                  <div>
                    <span className="font-medium">{selectedServerData.name}</span>
                    {selectedServerData.server_tier === "highend" && (
                      <span className="ml-2 px-2 py-0.5 rounded-full bg-yellow-500/20 text-yellow-400 text-xs">
                        High-End
                      </span>
                    )}
                    {selectedServerData.server_tier === "torrent" && (
                      <span className="ml-2 px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-400 text-xs">
                        Torrent
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              onClick={handleSubmit}
              disabled={!selectedServer || !paymentSlip || submitting}
              className="w-full py-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 font-bold text-lg hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-opacity"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <CheckCircle className="w-5 h-5" />
                  Submit Order
                </>
              )}
            </button>

            <p className="text-gray-500 text-xs text-center mt-4">
              Your order will be processed after we verify your payment
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}
