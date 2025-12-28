import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Register",
  description: "Create your DragonForce VPN account and get access to premium V2Ray configurations for all Sri Lankan ISPs.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function RegisterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
