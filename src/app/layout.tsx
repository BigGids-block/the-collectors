import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import AppChrome from "@/components/AppChrome";
import SiteFooter from "@/components/SiteFooter";
import ProgressBar from "@/components/ProgressBar";

const sans = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
  fallback: ["system-ui", "Segoe UI", "sans-serif"],
});

const title = "The Collectors: stories that worked for brands";
const description = "We collect the stories that worked for brands. A public library of campaigns, founder stories and product launches, drawn from every sector and every century.";

export const metadata: Metadata = {
  title: { default: title, template: "%s · The Collectors" },
  description,
  applicationName: "The Collectors",
  openGraph: { title, description, siteName: "The Collectors", type: "website" },
  twitter: { card: "summary_large_image", title, description },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={sans.variable} suppressHydrationWarning>
      <body>
        <ProgressBar />
        <AppChrome>
          {children}
        </AppChrome>
        <SiteFooter />
      </body>
    </html>
  );
}
