import type { Metadata } from "next";
import localFont from "next/font/local";
import { Inter_Tight, Instrument_Sans, Instrument_Serif } from "next/font/google";
import "./globals.css";
import "@/lib/globalPolyfill"; // Global polyfills for SSG and Edge Runtime
import PerformanceOptimizer from "@/components/PerformanceOptimizer";
import { CriticalPreload } from "./critical-preload";

import { ThemeProvider } from "@/context/ThemeProvider";
import themeInitScript from "./theme-init";
import { ChatProvider } from "@/context/ChatProvider";
import { LottieProvider } from "@/context/LottieProvider";
import { NavigationProvider } from "@/context/NavigationProvider";
import PageTransition from "@/components/page-transition";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});

const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

const interTight = Inter_Tight({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter-tight",
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: ["400"],
});

const instrumentSans = Instrument_Sans({
  variable: "--font-instrument-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    template: "%s | Kirby Cope",
    default: "Kirby Cope",
  },
  description: "A Computer Science student's small corner of the internet",
  metadataBase: new URL("https://kirbycope.com"),
  keywords:
    "computer science, philippines, bicol university, bu, webdev, ai, albay, bicol, web development, coding, portfolio, animation, design, graphic design, programmer, software engineer, frontend, UI/UX, NextJS, React, TailwindCSS, Vercel, Figma, Adobe, Illustrator, Photoshop, After Effects",
  authors: [{ name: "Kirby Cope" }],
  creator: "Kirby Cope",
  publisher: "Kirby Cope",
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "Kirby Cope",
    description: "A Computer Science student's small corner of the internet",
    type: "website",
    url: "https://kirbycope.com",
    siteName: "Kirby Cope",
    locale: "en_US",
    images: [
      {
        url: "https://kirbycope.com/og-image.png",
        width: 1200,
        height: 630,
        alt: "Kirby Cope's Portfolio",
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kirby Cope",
    description: "A computer science student's small corner of the internet",
    images: [
      {
        url: "https://kirbycope.com/og-image.png",
        width: 1200,
        height: 630,
        alt: "Kirby Cope's Portfolio",
      },
    ],
    creator: "@kirbycope",
    site: "@kirbycope",
  },
  alternates: {
    canonical: "https://kirbycope.com",
  },
  verification: {
    google: "verification-code", // Replace with your actual Google verification code
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Theme initialization script - must be at the top to prevent flicker */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />

        {/* Critical Preload & Early CSS */}
        <CriticalPreload />
        <style
          dangerouslySetInnerHTML={{
            __html: `
              /* Base styles */
              .light body { 
                background-color: #f9fafb; 
                color: #111827; 
              }
              .dark body { 
                background-color: #030712; 
                color: white; 
              }
              .fixed { position: fixed; }
              .inset-0 { top: 0; right: 0; bottom: 0; left: 0; }
              .z-[100] { z-index: 100; }
            `,
          }}
        />

        {/* Favicons & Manifest */}
        <link rel="icon" href="/favicon.ico" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link
          rel="icon"
          type="image/png"
          sizes="96x96"
          href="/favicon-96x96.png"
        />
        <link rel="manifest" href="/manifest.webmanifest" />

      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${interTight.variable} ${instrumentSans.variable} ${instrumentSerif.variable} ${instrumentSans.className} antialiased`}
      >
        <ThemeProvider>
          <LottieProvider>
            <NavigationProvider>
              <ChatProvider>
                <PerformanceOptimizer />
                <PageTransition>
                  {children}
                </PageTransition>
              </ChatProvider>
            </NavigationProvider>
          </LottieProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
