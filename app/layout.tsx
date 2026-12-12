import type { Metadata, Viewport } from "next";
import { Inter, Kanit, Krub } from "next/font/google";
import { Suspense } from "react";
import AnalyticsEvents from "../components/AnalyticsEvents";
import ConsentBanner from "../components/ConsentBanner";
import SmoothScroll from "../components/SmoothScroll";
import { OG_IMAGE } from "../lib/seo";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "../lib/site";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400"],
});

const kanit = Kanit({
  variable: "--font-kanit",
  subsets: ["latin"],
  weight: ["200", "300", "400", "500", "600", "700"],
  style: ["normal", "italic"],
});

const krub = Krub({
  variable: "--font-krub",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "fplaces — Find places, find people, find your way",
    template: "%s | fplaces",
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: "fplaces — Find places, find people, find your way",
    description: SITE_DESCRIPTION,
    url: "/",
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "fplaces — Find places, find people, find your way",
    description: SITE_DESCRIPTION,
    images: [OG_IMAGE.url],
  },
  icons: {
    icon: "/img/fplaces-icon.png",
    apple: "/img/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#e07a33",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${kanit.variable} ${krub.variable} h-full antialiased`}
    >
      <head />
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        <SmoothScroll />
        {children}
        <Suspense fallback={null}>
          <ConsentBanner />
        </Suspense>
        <Suspense fallback={null}>
          <AnalyticsEvents />
        </Suspense>
      </body>
    </html>
  );
}
