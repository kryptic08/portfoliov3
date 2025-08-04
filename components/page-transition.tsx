"use client";
import { useState, useEffect, useRef } from "react";
import { useTheme } from "@/context/ThemeProvider";
import { usePathname } from "next/navigation";
import { useNavigation } from "@/context/NavigationProvider";
import { motion, AnimatePresence } from "framer-motion";

interface PageTransitionProps {
  children: React.ReactNode;
  onComplete?: () => void;
}

/**
 * Simple page transition - just a basic screen cover
 */
export default function PageTransition({
  children,
  onComplete,
}: PageTransitionProps) {
  const { theme } = useTheme();
  const { navigationSource, shouldTriggerTransition } = useNavigation();
  const [isAnimating, setIsAnimating] = useState(false);
  const pathname = usePathname();
  const prevPathnameRef = useRef<string | null>(null);
  const isInitialLoad = useRef(true);

  useEffect(() => {
    // Only trigger transition for actual route changes, not modal toggles
    const isActualRouteChange =
      prevPathnameRef.current !== null &&
      prevPathnameRef.current !== pathname &&
      !isInitialLoad.current &&
      navigationSource === "route-change" &&
      shouldTriggerTransition;

    if (isActualRouteChange) {
      setIsAnimating(true);

      // Only reset scroll for actual route changes, not modal toggles
      window.scrollTo(0, 0);

      const timer = setTimeout(() => {
        setIsAnimating(false);
        if (onComplete) onComplete();
      }, 300);

      return () => clearTimeout(timer);
    } else if (isInitialLoad.current) {
      // Initial load - no animation
      setIsAnimating(false);
      if (onComplete) onComplete();
    }

    prevPathnameRef.current = pathname;
    isInitialLoad.current = false;
  }, [pathname, navigationSource, shouldTriggerTransition, onComplete]);

  const contentBg = theme === "light" ? "bg-gray-50" : "bg-gray-950";

  return (
    <>
      {/* Simple screen cover during actual transitions only */}
      <AnimatePresence>
        {isAnimating && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className={`fixed inset-0 z-[9998] ${contentBg}`}
          />
        )}
      </AnimatePresence>

      {/* Content - always visible */}
      <div
        className={`relative min-h-screen ${contentBg} transition-colors duration-300`}
      >
        {children}
      </div>
    </>
  );
}
