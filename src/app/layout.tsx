import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";
import { Toaster } from "react-hot-toast";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-poppins",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://dragonforce.lk";

export const metadata: Metadata = {
  title: {
    default: "DragonForce VPN - Premium V2Ray Configs Sri Lanka",
    template: "%s | DragonForce VPN",
  },
  description:
    "Sri Lanka's #1 Premium V2Ray VPN Configuration Provider. Get unlimited data, low latency gaming configs, and torrent support. Works with Dialog, Mobitel, SLT, Hutch & Airtel. One-time payment, 1-year validity.",
  keywords: [
    "V2Ray Sri Lanka",
    "VPN Sri Lanka",
    "DragonForce VPN",
    "Dialog VPN config",
    "Mobitel VPN config",
    "SLT VPN config",
    "gaming VPN Sri Lanka",
    "torrent VPN Sri Lanka",
    "unlimited data VPN",
    "V2Ray config buy",
    "premium VPN configs",
    "low latency gaming",
    "one time payment VPN",
  ],
  authors: [{ name: "DragonForce", url: siteUrl }],
  creator: "DragonForce",
  publisher: "DragonForce",
  metadataBase: new URL(siteUrl),
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName: "DragonForce VPN",
    title: "DragonForce VPN - Premium V2Ray Configs Sri Lanka",
    description:
      "Sri Lanka's #1 Premium V2Ray VPN Configuration Provider. Unlimited data, gaming optimized, torrent support. Works with all ISPs.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "DragonForce VPN - Premium V2Ray Configs",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "DragonForce VPN - Premium V2Ray Configs Sri Lanka",
    description:
      "Sri Lanka's #1 Premium V2Ray VPN Configuration Provider. Unlimited data, gaming optimized, torrent support.",
    images: ["/og-image.png"],
    creator: "@dragonforce_lk",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    other: [
      { rel: "mask-icon", url: "/safari-pinned-tab.svg", color: "#10b981" },
    ],
  },
  manifest: "/site.webmanifest",
  category: "technology",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#10b981" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0f0d" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${poppins.variable} font-sans antialiased text-white`}>
        <AuthProvider>
          {children}
          <Toaster
            position="top-center"
            toastOptions={{
              duration: 4000,
              style: {
                background: "#1a1f1c",
                color: "#fff",
                border: "1px solid #374151",
                borderRadius: "12px",
                padding: "12px 16px",
              },
              success: {
                iconTheme: {
                  primary: "#10b981",
                  secondary: "#fff",
                },
                style: {
                  border: "1px solid rgba(16, 185, 129, 0.3)",
                },
              },
              error: {
                iconTheme: {
                  primary: "#ef4444",
                  secondary: "#fff",
                },
                style: {
                  border: "1px solid rgba(239, 68, 68, 0.3)",
                },
              },
            }}
          />
        </AuthProvider>
      </body>
    </html>
  );
}
