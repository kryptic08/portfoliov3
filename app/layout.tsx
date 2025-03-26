import type { Metadata } from "next";
import localFont from "next/font/local";
import { JetBrains_Mono } from "next/font/google";
import "./globals.css";
import PerformanceOptimizer from "@/components/PerformanceOptimizer";
import { CriticalPreload } from "./critical-preload";
import LoadingScreen from "@/components/LoadingScreen";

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
    title: "Kirby Cope's Portfolio",
    description: "A Computer Science student's small corner of the internet",
    type: "website",
    url: "https://kirbycope.com",
    siteName: "Kirby Cope Portfolio",
    locale: "en_US",
    images: [
      {
        url: "https://kirbycope.com/og-image.png", // Use absolute URL with domain
        width: 1200,
        height: 630,
        alt: "Kirby Cope's Portfolio",
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kirby Cope's Portfolio",
    description: "A computer science student's small corner of the internet",
    images: ["https://kirbycope.com/og-image.png"], // Use absolute URL
    creator: "@kirbycope",
  },
  alternates: {
    canonical: "https://kirbycope.com",
  },
  verification: {
    google: "verification-code", // Replace with your actual Google verification code if available
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" prefix="og: https://ogp.me/ns#">
      <head>
        {/* Early loading script - runs before everything else */}
        <CriticalPreload />

        {/* Critical preloads with high fetch priority - prioritize first visible assets */}
        <link rel="preload" as="image" href="/BG.png" fetchPriority="high" />

        {/* Preconnect for faster DNS resolution */}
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

        {/* Critical inline CSS to avoid render blocking */}
        <style
          dangerouslySetInnerHTML={{
            __html: `
          body { background-color: #030712; color: white; }
          .fixed { position: fixed; }
          .inset-0 { top: 0; right: 0; bottom: 0; left: 0; }
          .bg-gray-950 { background-color: #030712; }
          .z-\\[100\\] { z-index: 100; }
          
          /* Add loading indicator styles */
          @keyframes pulse {
            0%, 100% { opacity: 0.6; }
            50% { opacity: 1; }
          }
          .loading-indicator {
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            z-index: 1000;
            animation: pulse 1.5s ease-in-out infinite;
          }
          .critical-assets-ready .loading-indicator {
            display: none;
          }
        `,
          }}
        />

        {/* Favicon and manifest - completely removed apple-touch-icon */}
        <link rel="icon" href="/favicon.ico" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link
          rel="icon"
          type="image/png"
          sizes="96x96"
          href="/favicon-96x96.png"
        />
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="manifest" href="/manifest.json" />

        {/* Add explicit OG meta tags to ensure maximum compatibility */}
        <meta property="og:title" content="Kirby Cope's Portfolio" />
        <meta
          property="og:description"
          content="A computer science student's small corner of the internet"
        />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://kirbycope.com" />
        <meta
          property="og:image"
          content="https://kirbycope.com/og-image.png"
        />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="Kirby Cope's Portfolio" />
        <meta property="og:site_name" content="Kirby Cope Portfolio" />
        <meta property="og:locale" content="en_US" />

        {/* Add Facebook-specific tags */}
        <meta property="fb:app_id" content="your-fb-app-id" />

        {/* Add WhatsApp and Messenger specific preview tag */}
        <meta
          property="og:image:secure_url"
          content="https://kirbycope.com/og-image.png"
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${jetbrainsMono.variable} font-jetbrains-mono antialiased`}
      >
        {/* Fast loading screen that shows immediately */}
        <LoadingScreen />

        {/* Legacy loading indicator now hidden by default */}
        <div className="loading-indicator" style={{ display: "none" }}>
          <svg
            width="38"
            height="38"
            viewBox="0 0 38 38"
            xmlns="http://www.w3.org/2000/svg"
            stroke="#fff"
          >
            <g fill="none" fillRule="evenodd">
              <g transform="translate(1 1)" strokeWidth="2">
                <circle strokeOpacity=".5" cx="18" cy="18" r="18" />
                <path d="M36 18c0-9.94-8.06-18-18-18">
                  <animateTransform
                    attributeName="transform"
                    type="rotate"
                    from="0 18 18"
                    to="360 18 18"
                    dur="1s"
                    repeatCount="indefinite"
                  />
                </path>
              </g>
            </g>
          </svg>
        </div>

        <PerformanceOptimizer />
        {children}
      </body>
    </html>
  );
}
