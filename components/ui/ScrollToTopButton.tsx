"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp } from "lucide-react";
import { useSound } from "@/hooks/useSound";
import { cn } from "@/lib/utils";

interface ScrollToTopButtonProps {
  label?: string;
  className?: string;
}

/**
 * Material Design 3 Standard Floating Action Button (FAB) for returning to top.
 */
export function ScrollToTopButton({
  label = "Back to top",
  className,
}: ScrollToTopButtonProps) {
  const { play } = useSound();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 360);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, scale: 0.85, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.85, y: 12 }}
          transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
          className={cn("fixed bottom-6 left-5 sm:bottom-8 sm:left-7 z-40", className)}
        >
          <button
            type="button"
            onClick={() => {
              play("button-click");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            aria-label={label}
            title={label}
            className="group relative flex h-14 w-14 items-center justify-center rounded-[16px] bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] shadow-[0_4px_8px_3px_rgba(0,0,0,0.12),0_1px_3px_rgba(0,0,0,0.22)] transition-all duration-200 hover:shadow-[0_6px_12px_4px_rgba(0,0,0,0.16),0_2px_4px_rgba(0,0,0,0.24)] active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-sys-color-primary)] focus-visible:ring-offset-2"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[16px] bg-[var(--md-sys-color-on-primary-container)] opacity-0 transition-opacity duration-200 group-hover:opacity-[0.08] group-active:opacity-[0.12]"
            />
            <ArrowUp className="relative z-10 h-6 w-6" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default ScrollToTopButton;
