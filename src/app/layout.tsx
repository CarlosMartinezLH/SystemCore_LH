import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import CookieConsentBanner from "@/components/CookieConsentBanner";
import AnalyticsLoader from "@/components/AnalyticsLoader";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://tienda.lanahora.com").replace(/\/$/, "");
const GOOGLE_BUSINESS_URL = (process.env.NEXT_PUBLIC_GOOGLE_BUSINESS_URL || "").trim();

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#132A60",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "LanAhora SystemCore — Sistema Central & Originación",
    template: "%s | Financiera LanAhora",
  },
  description:
    "Plataforma central de crédito por vales digitales, red de distribuidoras, LanaTienda a 16 quincenas y dispersión SPEI de Financiera LanAhora (SOFOM E.N.R.).",
  applicationName: "LanAhora SystemCore",
  keywords: [
    "Financiera LanAhora",
    "crédito por vales",
    "LanaTienda 16 quincenas",
    "SOFOM ENR Saltillo",
    "distribuidoras LanAhora",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "es_MX",
    url: SITE_URL,
    siteName: "Financiera LanAhora",
    title: "LanAhora SystemCore — Crédito por Vales y LanaTienda",
    description:
      "Plataforma financiera y tienda en línea a 16 quincenas fijas de Financiera LanAhora (SOFOM E.N.R.).",
    images: [{ url: "/lanahora-logo.png", width: 512, height: 512, alt: "Financiera LanAhora" }],
  },
  twitter: {
    card: "summary",
    title: "Financiera LanAhora — SystemCore & LanaTienda",
    description: "Crédito por vales digitales y LanaTienda a 16 quincenas fijas.",
    images: ["/lanahora-logo.png"],
  },
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "FinancialService",
  name: "Financiera LanAhora (Solu Regio S.A. de C.V., SOFOM, E.N.R.)",
  url: SITE_URL,
  logo: `${SITE_URL}/lanahora-logo.png`,
  telephone: "+52-844-601-1797",
  address: {
    "@type": "PostalAddress",
    streetAddress: "C. Hidalgo #382 Nte., Col. Centro",
    addressLocality: "Saltillo",
    addressRegion: "Coahuila",
    postalCode: "25000",
    addressCountry: "MX",
  },
  sameAs: [
    "https://facebook.com/lanahora",
    "https://instagram.com/lanahora",
    ...(GOOGLE_BUSINESS_URL ? [GOOGLE_BUSINESS_URL] : []),
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es-MX"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-[#f0f4fa] text-slate-900">
        {children}
        <CookieConsentBanner />
        <AnalyticsLoader />
      </body>
    </html>
  );
}
