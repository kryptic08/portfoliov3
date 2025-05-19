"use client";
import React, { useState, useEffect } from "react";
import { NavbarMenu } from "@/components/ui/navbar-menu";
import { JetBrains_Mono } from "next/font/google";
import CertificateGrid from "@/components/certificates/certificate-grid";
import { Certificate } from "@/components/certificates/certificate-grid";
import { getCertificates } from "@/data/certificates";
import PageTransition from "@/components/page-transition";
import { useTheme } from "@/context/ThemeProvider";
import { motion } from "framer-motion";
import { GlowingButton } from "@/components/ui/glowing-button";
import { ArrowUpCircleIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
});

export default function CertificatesPage() {
  const { theme } = useTheme();
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(true);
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

  return (
    <main
      className={`${jetbrains.className} relative min-h-screen w-full ${
        theme === "light" ? "bg-gray-50" : "bg-gray-950"
      } flex flex-col scrollbar-hide overflow-x-hidden transition-colors duration-300`}
    >
      {/* Fixed navbar at top with reduced bottom padding */}
      <motion.div
        className={`fixed top-0 left-0 right-0 w-full py-3 px-4 sm:py-4 sm:px-5 z-50 ${
          theme === "light"
            ? "bg-gray-50/80 backdrop-blur-md border-b border-gray-200/20 shadow-sm"
            : "bg-gray-950/80 backdrop-blur-md border-b border-white/10 shadow-md"
        } transition-colors duration-300`}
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
        <NavbarMenu title="Certificates" />
      </motion.div>

      {/* Main content with reduced padding */}
      <div className="container mx-auto px-0 sm:px-4">
        <PageTransition onComplete={handleTransitionComplete} />

        <div id="top" className="flex-1">
          <div
            className={`transition-opacity duration-500 ${
              contentVisible ? "opacity-100" : "opacity-0"
            }`}
          >
            {navbarVisible && (
              <div
                className={cn(
                  "transition-opacity duration-500",
                  contentVisible ? "opacity-100" : "opacity-0"
                )}
              >
                {/* Title and description section */}
                <div className="pt-[90px] pb-6 px-4">
                  <h1
                    className={`text-3xl md:text-4xl font-bold mb-3 ${
                      theme === "light" ? "text-gray-800" : "text-gray-100"
                    }`}
                  >
                    Certificates & Certifications
                  </h1>
                  <p
                    className={`text-lg ${
                      theme === "light" ? "text-gray-600" : "text-gray-300"
                    }`}
                  >
                    Showcasing my certificates from various fields of the tech
                    Industry
                  </p>
                </div>

                {/* Certificates grid */}
                <div className="relative px-4 pb-16">
                  {loading ? (
                    <div className="flex justify-center items-center min-h-[50vh]">
                      <div
                        className={`animate-spin rounded-full h-16 w-16 border-4 ${
                          theme === "light"
                            ? "border-gray-200 border-t-blue-500"
                            : "border-gray-700 border-t-blue-500"
                        } transition-colors duration-300`}
                      ></div>
                    </div>
                  ) : (
                    <CertificateGrid certificates={certificates} />
                  )}
                </div>

                {/* Back to top button */}
                <div className="fixed bottom-5 right-5 z-40">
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
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
