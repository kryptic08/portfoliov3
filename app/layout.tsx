import type { Metadata } from "next";
import localFont from "next/font/local";
import { JetBrains_Mono, Inter_Tight } from "next/font/google";
import "./globals.css";
import "@/lib/globalPolyfill"; // Global polyfills for SSG and Edge Runtime
import PerformanceOptimizer from "@/components/PerformanceOptimizer";
import { CriticalPreload } from "./critical-preload";
import { ThemeProvider } from "@/context/ThemeProvider";
import themeInitScript from "./theme-init";
import { ChatProvider } from "@/context/ChatProvider";
import { LottieProvider } from "@/context/LottieProvider";
import { NavigationProvider } from "@/context/NavigationProvider";

// Temporarily disable edge runtime to fix window.location issues during development
// export const runtime =
//   process.env.NODE_ENV === "production" ? "edge" : undefined;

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

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jetbrains-mono",
});

const interTight = Inter_Tight({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter-tight",
});

export const metadata: Metadata = {
  title: {
    template: "%s | Kirby Cope",
    default: "Kirby Cope",
  },
  description: "A Computer Science student's small corner of the internet",
  metadataBase: new URL("https://kirbycope.com"),
  keywords:
    "computer science, albay, bicol, web development, coding, portfolio, animation, design, graphic design, programmer, software engineer, frontend, UI/UX, NextJS, React, TailwindCSS, Vercel, Figma, Adobe, Illustrator, Photoshop, After Effects",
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
        <title>Kirby Cope</title>
        {/* Theme initialization script - must be at the top to prevent flicker */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />

        {/* Critical Preload & Early CSS */}
        <CriticalPreload />
        <link
          rel="preconnect"
          href="https://fonts.googleapis.com"
          crossOrigin="anonymous"
        />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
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

        {/* Open Graph Meta Tags */}
        <meta property="og:url" content="https://kirbycope.com" />
        <meta property="og:type" content="website" />
        <meta property="og:title" content="Kirby Cope's Portfolio" />
        <meta
          property="og:description"
          content="A computer science student's small corner of the internet"
        />
        <meta
          property="og:image"
          content="https://kirbycope.com/og-image.png"
        />
        <meta property="og:site_name" content="Kirby Cope" />
        <meta property="og:locale" content="en_US" />

        {/* Twitter Meta Tags */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta property="twitter:url" content="https://kirbycope.com" />
        <meta name="twitter:title" content="Kirby Cope's Portfolio" />
        <meta
          name="twitter:description"
          content="A computer science student's small corner of the internet"
        />
        <meta
          name="twitter:image"
          content="https://kirbycope.com/og-image.png"
        />
        <meta name="twitter:site" content="@kirbycope" />
        <meta name="twitter:creator" content="@kirbycope" />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${jetbrainsMono.variable} ${interTight.variable} font-jetbrains-mono antialiased`}
      >
        <ThemeProvider>
          <LottieProvider>
            <NavigationProvider>
              <ChatProvider>
                <PerformanceOptimizer />
                {children}
              </ChatProvider>
            </NavigationProvider>
          </LottieProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
