import type { Metadata } from "next";
import { Bricolage_Grotesque, Hanken_Grotesk } from "next/font/google";
import "./globals.css";

const display = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-display",
});

const body = Hanken_Grotesk({
  subsets: ["latin"],
  variable: "--font-body",
});

export const metadata: Metadata = {
  icons: {
    icon: {
      url: "/aeri/aegora-brand-mark.png",
      type: "image/png",
      sizes: "1254x1254",
    },
    apple: "/aeri/aegora-brand-mark.png",
  },
  title: "Aegora: Autonomy, without losing control",
  description:
    "Give AI agents bounded spending authority with policy-driven decisions, human review and traceable evidence. Explore Aegora’s simulated workspace.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`} suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
