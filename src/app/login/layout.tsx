import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Login",
  description: "Login to your DragonForce VPN account to access premium V2Ray configurations and manage your subscriptions.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
