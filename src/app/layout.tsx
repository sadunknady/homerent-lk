import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next";
import Footer from "@/components/Footer";
import MobileBottomNav from "@/components/MobileBottomNav";

const inter = Inter({ subsets: ["latin"] });

export const viewport: Viewport = {
  themeColor: "#059669",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  metadataBase: new URL("https://homerent.lk"),
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "HomeRent.lk",
  },
  title: {
    default: "HomeRent.lk - Houses, Annexes & Apartments for Rent in Sri Lanka",
    template: "%s | HomeRent.lk",
  },
  description:
    "Find the best houses, annexes, apartments, rooms, and commercial properties for rent in Sri Lanka. Browse verified rental listings in Colombo, Kandy, Nugegoda, Maharagama, Gampaha, and islandwide on HomeRent.lk.",
  keywords: [
    "house for rent in sri lanka",
    "annex for rent in sri lanka",
    "apartment for rent colombo",
    "house for rent in kandy",
    "boarding places in sri lanka",
    "rooms for rent",
    "rental properties sri lanka",
    "homerent.lk",
    "lanka rent",
    "property rent sri lanka",
  ],
  authors: [{ name: "HomeRent.lk" }],
  creator: "HomeRent.lk",
  publisher: "HomeRent.lk",
  alternates: {
    canonical: "https://homerent.lk",
  },
  openGraph: {
    title: "HomeRent.lk - Find Your Perfect Home in Sri Lanka",
    description:
      "Browse houses, annexes, and apartments for rent across Sri Lanka. Post your property ad for free!",
    url: "https://homerent.lk",
    siteName: "HomeRent.lk",
    images: [
      {
        url: "/logo.png",
        width: 800,
        height: 600,
        alt: "HomeRent.lk - Sri Lanka Property Rentals",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "HomeRent.lk - Houses & Annexes for Rent in Sri Lanka",
    description:
      "Find rental properties across Sri Lanka or post your rental ad for free.",
    images: ["/logo.png"],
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
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.className} suppressHydrationWarning={true}>
      <body suppressHydrationWarning={true} style={{ margin: 0, padding: 0, paddingBottom: "72px" }}>
        {children}
        <Footer />
        <MobileBottomNav />
        <Analytics />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function () {
                  navigator.serviceWorker.register('/sw.js').catch(function () {});
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}