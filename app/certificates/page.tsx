"use client";
import React, { useState, useEffect } from "react";

import PageTransition from "@/components/page-transition";
import { CertificateGrid } from "@/components/certificates/certificate-grid";
import { Certificate } from "@/components/certificates/certificate-grid";
import { getCertificates } from "@/lib/certificates";
import { useTheme } from "@/context/ThemeProvider";
import { GlowingButton } from "@/components/ui/glowing-button";
import { ArrowUpCircleIcon } from "lucide-react";
import { NavbarMenuGlass } from "@/components/ui/navbar-menu-glass";
import { RadialMenu } from "@/components/ui/radial-menu";
import { motion } from "framer-motion";
import { useSound } from "@/hooks/useSound";
import { useNavigation } from "@/context/NavigationProvider";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { markHomeIntroConsumed } from "@/lib/intro";

export default function CertificatesPage() {
  const { theme } = useTheme();
  const { play } = useSound();
  const { setNavigationSource, setShouldTriggerTransition } = useNavigation();
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [contentVisible, setContentVisible] = useState(false);
  const [isRadialMenuOpen, setIsRadialMenuOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [navbarVisible, setNavbarVisible] = useState(true);

  // Mark intro as consumed so navigating home from here treats it like a normal page transition
  useEffect(() => {
    markHomeIntroConsumed();
  }, []);

  // Function to handle transition completion
  const handleTransitionComplete = () => {
    setContentVisible(true);
  };

  useEffect(() => {
    async function loadCertificates() {
      setLoading(true);
      try {
        const data = await getCertificates();
        setCertificates(data);
      } catch (error) {
        console.error("Failed to load certificates:", error);
      } finally {
        setLoading(false);
      }
    }

    loadCertificates();
  }, []);

  // Handle window resize to determine if desktop
  useEffect(() => {
    const handleResize = () => {
      setIsDesktop(window.innerWidth >= 768);
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Show navbar after delay
  useEffect(() => {
    const timer = setTimeout(() => {
      setNavbarVisible(true);
    }, 300);

    return () => clearTimeout(timer);
  }, []);

  // ESC key listener for desktop radial menu only
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isDesktop) {
        setIsRadialMenuOpen(!isRadialMenuOpen);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isRadialMenuOpen, isDesktop]);

  const handleMenuToggle = () => {
    // Set navigation source to modal toggle to prevent transitions
    setNavigationSource("modal-toggle");
    setShouldTriggerTransition(false);
    setIsRadialMenuOpen(!isRadialMenuOpen);
  };

  return (
    <>
      {/* Fixed navbar outside PageTransition - always visible with highest z-index */}
      {navbarVisible && (
        <div
          className="fixed top-0 inset-x-0 z-[9999] flex justify-center pointer-events-none"
          style={{
            position: "fixed",
            willChange: "auto",
            transform: "translateZ(0)", // Force hardware acceleration and new stacking context
            backfaceVisibility: "hidden", // Ensure stability
          }}
        >
          <div className="pointer-events-auto">
            <NavbarMenuGlass onMenuToggle={handleMenuToggle} />
          </div>
        </div>
      )}

      <PageTransition onComplete={handleTransitionComplete}>
        <main
          className={`font-instrument-sans relative min-h-screen w-full ${
            theme === "light" ? "bg-gray-50" : "bg-gray-950"
          } flex flex-col transition-colors duration-300 pb-24`}
        >
          {/* Main content */}
          <div className="container mx-auto px-0 sm:px-4">
            <div id="top" className="flex-1">
              <div
                className={`transition-opacity duration-500 ${
                  contentVisible ? "opacity-100" : "opacity-0"
                }`}
              >
                <div className="transition-opacity duration-500 opacity-100">
                  {/* Title section with updated padding */}
                  <div className="pt-24 pb-12 px-6 sm:px-8">
                    <div
                      className={`inline-block px-3 py-1 rounded-full text-xs font-semibold mb-4 ${
                        theme === "light"
                          ? "bg-[#22C55E]/10 text-[#22C55E]"
                          : "bg-[#22C55E]/10 text-[#22C55E]"
                      }`}
                    >
                      ACHIEVEMENTS
                    </div>
                    <h1
                      className={`font-inter-tight text-5xl md:text-6xl lg:text-7xl font-bold mb-6 ${
                        theme === "light" ? "text-gray-800" : "text-gray-100"
                      } transition-colors duration-300`}
                    >
                      Certificates
                    </h1>
                    <p
                      className={`font-instrument-sans text-lg ${
                        theme === "light" ? "text-gray-600" : "text-gray-300"
                      } transition-colors duration-300 max-w-2xl leading-relaxed`}
                    >
                      Showcasing my certificates from various fields of the tech
                      Industry
                    </p>
                    <div
                      className={`w-full h-px mt-8 bg-gradient-to-r ${
                        theme === "light"
                          ? "from-gray-300/20 via-gray-500/30 to-gray-300/20"
                          : "from-gray-700/20 via-[#22C55E]/20 to-gray-700/20"
                      }`}
                    />
                    <ThemeToggle className="mt-4" />
                  </div>

                  {/* Certificates grid */}
                  <div className="relative px-4 pb-16">
                    {loading ? (
                      <div className="flex justify-center items-center min-h-[50vh]">
                        <div
                          className={`animate-spin rounded-full h-16 w-16 border-4 ${
                            theme === "light"
                              ? "border-gray-200 border-t-[#22C55E]"
                              : "border-gray-700 border-t-[#22C55E]"
                          } transition-colors duration-300`}
                        ></div>
                      </div>
                    ) : (
                      <CertificateGrid certificates={certificates} />
                    )}
                  </div>

                  {/* Back to top button - adjusted for navbar */}
                  <div className="fixed bottom-24 right-5 z-40">
                    <GlowingButton
                      title="Top"
                      icon={<ArrowUpCircleIcon className="h-5 w-5" />}
                      href="#top"
                      variant="default"
                      className={`w-auto inline-flex ${
                        theme === "light"
                          ? "bg-white border-gray-200/50"
                          : "bg-gray-950 border-white/10"
                      } transition-colors duration-300`}
                      borderWidth={1}
                      blur={0}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Radial Menu */}
          <RadialMenu
            isOpen={isRadialMenuOpen}
            onClose={() => setIsRadialMenuOpen(false)}
            isMobile={!isDesktop}
          />
        </main>
      </PageTransition>
    </>
  );
}
