import type { Metadata } from "next";
import localFont from "next/font/local";
import { JetBrains_Mono } from "next/font/google";
import "./globals.css";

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
  title: "Portfolio",
  description: "Kirby Cope's portfolio",
  metadataBase: new URL("https://kirbycope.com"),
  openGraph: {
    title: "Kirby Cope's Portfolio",
    description:
      "Software engineer passionate about building great user experiences",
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
    description:
      "Software engineer passionate about building great user experiences",
    images: ["/og-image.png"],
    creator: "@kirby_cope",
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
        <link rel="icon" href="/favicon.ico" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link
          rel="icon"
          type="image/png"
          sizes="96x96"
          href="/favicon-96x96.png"
        />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${jetbrainsMono.variable} font-jetbrains-mono antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
