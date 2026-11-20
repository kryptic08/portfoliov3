import type { Metadata } from "next";
import localFont from "next/font/local";
import { Inter_Tight, Instrument_Sans, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { CriticalPreload } from "./critical-preload";

import { ThemeProvider } from "@/context/ThemeProvider";
import themeInitScript from "./theme-init";
import { NavigationProvider } from "@/context/NavigationProvider";
import PageTransition from "@/components/page-transition";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
  display: "swap",
});

const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
  display: "swap",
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
  style: ["normal", "italic"],
  display: "swap",
});

const instrumentSans = Instrument_Sans({
  variable: "--font-instrument-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    template: "%s | Kirby Cope",
    default: "Kirby Cope | CS Student, Full-Stack Developer & Multimedia Artist",
  },
  description:
    "Official portfolio of Kirby Cope (Kirby O. Cope) — Computer Science student at Bicol University, Full-Stack Web Developer (Next.js, React, TypeScript, AI), and Multimedia & Motion Designer based in Albay, Bicol, Philippines.",
  metadataBase: new URL("https://kirbycope.com"),
  keywords:
    "Kirby Cope, Kirby O. Cope, computer science, philippines, bicol university, bu, webdev, ai, albay, bicol, web development, coding, portfolio, animation, design, graphic design, programmer, software engineer, frontend, UI/UX, NextJS, React, TailwindCSS, Vercel, Figma, Adobe, Illustrator, Photoshop, After Effects",
  authors: [{ name: "Kirby Cope", url: "https://kirbycope.com" }],
  creator: "Kirby Cope",
  publisher: "Kirby Cope",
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
  openGraph: {
    title: "Kirby Cope | CS Student, Full-Stack Developer & Multimedia Artist",
    description:
      "Official portfolio of Kirby Cope — Computer Science student at Bicol University, Full-Stack Web Developer, and Multimedia & Motion Designer based in Bicol, Philippines.",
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
    title: "Kirby Cope | CS Student, Full-Stack Developer & Multimedia Artist",
    description:
      "Official portfolio of Kirby Cope — Computer Science student at Bicol University, Full-Stack Web Developer, and Multimedia & Motion Designer.",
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
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": "https://kirbycope.com/#person",
      name: "Kirby Cope",
      alternateName: "Kirby O. Cope",
      url: "https://kirbycope.com",
      image: "https://kirbycope.com/og-image.png",
      email: "mailto:coding@kirbycope.com",
      jobTitle: "Full-Stack Developer & Multimedia Artist",
      description:
        "Computer Science student at Bicol University, Full-Stack Developer specializing in Next.js, React, TypeScript, and AI-driven interactive web experiences, and Multimedia & Motion Designer from Albay, Bicol, Philippines.",
      alumniOf: {
        "@type": "CollegeOrUniversity",
        name: "Bicol University",
        sameAs: "https://bicol-u.edu.ph/",
      },
      address: {
        "@type": "PostalAddress",
        addressRegion: "Bicol",
        addressLocality: "Albay",
        addressCountry: "PH",
      },
      knowsAbout: [
        "Full-Stack Web Development",
        "Next.js",
        "React",
        "TypeScript",
        "JavaScript",
        "Tailwind CSS",
        "Three.js",
        "WebGL",
        "GSAP",
        "Framer Motion",
        "Artificial Intelligence",
        "Python",
        "C++",
        "Java",
        "UI/UX Design",
        "Motion Graphics",
        "Adobe After Effects",
        "Adobe Illustrator",
        "Adobe Photoshop",
        "Figma",
      ],
      sameAs: [
        "https://github.com/kryptic08",
        "https://www.facebook.com/kirby.cope.37",
        "https://blog.kirbycope.com",
      ],
    },
    {
      "@type": "WebSite",
      "@id": "https://kirbycope.com/#website",
      url: "https://kirbycope.com",
      name: "Kirby Cope Portfolio",
      description:
        "Interactive portfolio of Kirby Cope — Computer Science student, Full-Stack Developer, and Multimedia Artist.",
      publisher: {
        "@id": "https://kirbycope.com/#person",
      },
      inLanguage: "en-US",
    },
    {
      "@type": "ProfilePage",
      "@id": "https://kirbycope.com/#profilepage",
      url: "https://kirbycope.com",
      name: "Kirby Cope — Portfolio",
      isPartOf: {
        "@id": "https://kirbycope.com/#website",
      },
      about: {
        "@id": "https://kirbycope.com/#person",
      },
      mainEntity: {
        "@id": "https://kirbycope.com/#person",
      },
    },
  ],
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
                background-color: #F4F7FA; 
                color: #001427; 
              }
              .dark body { 
                background-color: #001427; 
                color: #F5F7FA; 
              }
              .fixed { position: fixed; }
              .inset-0 { top: 0; right: 0; bottom: 0; left: 0; }
              .z-\\[100\\] { z-index: 100; }
            `,
          }}
        />

        {/* Preload critical Lottie animations so they fetch in parallel with HTML/JS */}
        <link
          rel="preload"
          href="/kirby-logo.lottie"
          as="fetch"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/kry-logo-animation.lottie"
          as="fetch"
          crossOrigin="anonymous"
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
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />

      </head>
      <body
        suppressHydrationWarning
        className={`${geistSans.variable} ${geistMono.variable} ${interTight.variable} ${instrumentSans.variable} ${instrumentSerif.variable} ${instrumentSans.className} antialiased`}
      >
        <ThemeProvider>
          <NavigationProvider>
            <PageTransition>
              {children}
            </PageTransition>
          </NavigationProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
