"use client";
import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { NavbarMenuGlass } from "@/components/ui/navbar-menu-glass";
import { RadialMenu } from "@/components/ui/radial-menu";

interface SharedLayoutProps {
  children: React.ReactNode;
  title?: string;
  showNavbar?: boolean;
  navbarDelay?: number;
}

export const SharedLayout: React.FC<SharedLayoutProps> = ({
  children,
  title = "Portfolio",
  showNavbar = true,
  navbarDelay = 300,
}) => {
  const [isRadialMenuOpen, setIsRadialMenuOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [navbarVisible, setNavbarVisible] = useState(false);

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
    if (showNavbar) {
      const timer = setTimeout(() => {
        setNavbarVisible(true);
      }, navbarDelay);

      return () => clearTimeout(timer);
    }
  }, [showNavbar, navbarDelay]);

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
    setIsRadialMenuOpen(!isRadialMenuOpen);
  };

  return (
    <>
      {/* Navbar - fixed at bottom */}
      {showNavbar && (
        <motion.div
          className="fixed bottom-4 left-4 right-4 z-[190] flex justify-center"
          initial={{ y: 100, opacity: 0 }}
          animate={{
            y: navbarVisible ? 0 : 100,
            opacity: navbarVisible ? 1 : 0,
          }}
          transition={{
            duration: 0.5,
            ease: [0.25, 0.46, 0.45, 0.94],
          }}
        >
          <NavbarMenuGlass title={title} onMenuToggle={handleMenuToggle} />
        </motion.div>
      )}

      {children}

      {/* Radial Menu */}
      {showNavbar && (
        <RadialMenu
          isOpen={isRadialMenuOpen}
          onClose={() => setIsRadialMenuOpen(false)}
          isMobile={!isDesktop}
        />
      )}
    </>
  );
};
