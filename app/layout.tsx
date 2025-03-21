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
  description: "Kirby Cope's portfolio",
  metadataBase: new URL("https://kirbycope.com"),
  openGraph: {
    title: "Kirby Cope's Portfolio",
    description: "A Computer Science Student's small corner of the internet. ",
    type: "website",
    url: "https://kirbycope.com",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Kirby Cope's Portfolio",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kirby Cope's Portfolio",
    description: "A Computer Science Student's small corner of the internet. ",
    images: ["/og-image.png"],
    creator: "https://www.facebook.com/kirby.cope.37",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        {/* Early loading script - runs before everything else */}
        <CriticalPreload />

        {/* Critical preloads with high fetch priority - prioritize first visible assets */}
        <link rel="preload" as="image" href="/BG.png" fetchPriority="high" />
        <link
          rel="preload"
          as="font"
          href="/fonts/jetbrains-mono.woff2"
          type="font/woff2"
          crossOrigin="anonymous"
          fetchPriority="high"
        />

        {/* Directly preload Hello and Lanyard components first */}
        <link
          rel="preload"
          href="/_next/static/chunks/components_Hello.js"
          as="script"
          fetchPriority="high"
        />
        <link
          rel="preload"
          href="/_next/static/chunks/components_Lanyard_Lanyard.js"
          as="script"
          fetchPriority="high"
        />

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

        {/* Favicon and manifest */}
        <link rel="icon" href="/favicon.ico" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link
          rel="icon"
          type="image/png"
          sizes="96x96"
          href="/favicon-96x96.png"
        />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="manifest" href="/manifest.json" />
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
