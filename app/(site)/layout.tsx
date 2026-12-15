import type { Metadata } from "next";
import { Archivo, Barlow_Condensed } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SiteChrome } from "@/components/site-chrome";
import { GoogleAnalytics } from "@/components/google-analytics";
import { defaultSocialImage, siteUrl } from "@/lib/seo";
import "./globals.css";

const archivo = Archivo({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
  fallback: ["Arial", "sans-serif"],
});

const barlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
  display: "swap",
  fallback: ["Arial Narrow", "Arial", "sans-serif"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Resibond | Professional Sealants & Adhesives", template: "%s | Resibond" },
  applicationName: "Resibond",
  description: "Explore Resibond professional sealants and adhesives by product, chemistry, application, environment or substrate.",
  authors: [{ name: "Resibond", url: siteUrl }],
  creator: "Resibond",
  publisher: "Astral Adhesives",
  category: "Professional sealants and adhesives",
  keywords: ["Resibond", "sealants", "adhesives", "silicone sealant", "acrylic sealant", "hybrid sealant", "construction adhesive"],
  formatDetection: { telephone: false, email: false, address: false },
  icons: { icon: [{ url: "/icon.png", type: "image/png", sizes: "287x277" }], apple: [{ url: "/icon.png" }] },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
  openGraph: { type: "website", locale: "en_IN", siteName: "Resibond", title: "Resibond | Professional Sealants & Adhesives", description: "Find the right Resibond product for every critical joint.", url: siteUrl, images: [{ url: defaultSocialImage, alt: "Resibond professional sealants and adhesives range" }] },
  twitter: { card: "summary_large_image", title: "Resibond | Professional Sealants & Adhesives", description: "Find the right Resibond product for every critical joint.", images: [defaultSocialImage] },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" data-scroll-behavior="smooth" className={`${archivo.variable} ${barlowCondensed.variable}`}><body><a className="skip-link" href="#main-content">Skip to main content</a><SiteChrome>{children}</SiteChrome><GoogleAnalytics /><Analytics /></body></html>;
}
