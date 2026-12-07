import type { Metadata } from "next";
import { Inter, Kanit, Krub } from "next/font/google";
import { Suspense } from "react";
import AnalyticsEvents from "../components/AnalyticsEvents";
import ConsentBanner from "../components/ConsentBanner";
import SmoothScroll from "../components/SmoothScroll";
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
  title: "fplaces — Find places, find people, find your way",
  description:
    "Navigate, discover, and share your way through any venue with fplaces.",
  icons: {
    icon: "/img/fplaces-icon.png",
  },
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
