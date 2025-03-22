"use client";

import { useState } from "react";
import {
  Construction,
  Clock,
  HardHat,
  AlertTriangle,
  Home,
} from "lucide-react";
import { NavbarMenu } from "@/components/ui/navbar-menu";
import PageTransition from "@/components/page-transition";
import { motion } from "framer-motion";
import { JetBrains_Mono } from "next/font/google";
import { GlowingButton } from "@/components/ui/glowing-button";

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
});

export default function BlogPage() {
  const [contentVisible, setContentVisible] = useState(false);
  const [navbarVisible, setNavbarVisible] = useState(false);

  // Function to handle transition completion
  const handleTransitionComplete = () => {
    // Show navbar first
    setNavbarVisible(true);
    // Then show content with a slight delay
    setTimeout(() => {
      setContentVisible(true);
    }, 300);
  };

  return (
    <main
      className={`${jetbrains.className} relative min-h-screen w-full bg-gray-950 flex flex-col scrollbar-hide`}
    >
      {/* Page Transition Animation */}
      <PageTransition onComplete={handleTransitionComplete} />

      {/* Animated Navbar */}
      <motion.div
        className="fixed top-0 left-0 right-0 w-full py-4 px-5 sm:px-10 z-50 bg-gray-950/60 backdrop-blur-md border-b border-gray-800/20"
        initial={{ y: -100, opacity: 0 }}
        animate={{
          y: navbarVisible ? 0 : -100,
          opacity: navbarVisible ? 1 : 0,
        }}
        transition={{
          duration: 0.5,
          ease: [0.25, 0.46, 0.45, 0.94],
        }}
      >
        <NavbarMenu />
      </motion.div>

      {/* Content with padding to prevent overlapping with navbar */}
      <div id="blog" className="pt-[70px] flex flex-col w-full">
        <div
          className={`transition-opacity duration-500 ${
            contentVisible ? "opacity-100" : "opacity-0"
          }`}
        >
          <div className="mt-6 flex justify-center pb-10">
            <GlowingButton
              title="Go Home"
              icon={<Home className="h-5 w-5" />}
              href="/"
              variant="default"
              className="w-auto inline-flex"
            />
          </div>

          <div className="container mx-auto px-4 py-16 flex flex-col items-center justify-center">
            <div className="flex items-center gap-4 mb-6">
              <Construction size={48} className="text-yellow-500" />
              <HardHat size={48} className="text-yellow-500" />
            </div>

            <h1 className="text-6xl md:text-7xl lg:text-8xl font-bold text-center mb-8 bg-gradient-to-r from-blue-600 to-purple-600 text-transparent bg-clip-text">
              Coming Soon
            </h1>

            <div className="flex items-center gap-3 mb-6">
              <AlertTriangle size={28} className="text-amber-500" />
              <h2 className="text-2xl md:text-3xl font-semibold text-gray-300">
                Under Construction
              </h2>
              <AlertTriangle size={28} className="text-amber-500" />
            </div>

            <div className="flex items-center mt-4 text-gray-400">
              <Clock className="mr-2" />
              <p className="text-lg">Check back later for exciting content!</p>
            </div>

            <p className="max-w-2xl text-center mt-8 text-gray-400">
              I am still coding and writing the content for this page. Please
              check back later for updates.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
