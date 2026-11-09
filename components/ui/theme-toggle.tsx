"use client";
import { useTheme } from "@/context/ThemeProvider";
import { motion } from "framer-motion";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";

interface ThemeToggleProps {
  className?: string;
  minimal?: boolean;
}

export function ThemeToggle({ className = "", minimal = false }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    setMounted(true);
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  if (!mounted) return <div className={`h-7 w-12 md:h-8 md:w-16 ${className}`}></div>;

  const dims = isMobile 
    ? { w: "w-11", x: "20px", thumb: "w-5" } 
    : { w: "w-14", x: "24px", thumb: "w-6.5" };

  return (
    <motion.button
      onClick={toggleTheme}
      aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
      whileTap={{ scale: 0.95 }}
      className={cn(
        "relative flex items-center p-1 rounded-full transition-all duration-500 group overflow-hidden",
        minimal 
          ? "bg-white/5 hover:bg-white/10" 
          : theme === "dark" ? "bg-gray-900/40 border border-white/10" : "bg-gray-100 border border-black/5",
        dims.w,
        "h-7 md:h-8",
        className
      )}
    >
      {/* Sliding Highlight */}
      <motion.div
        className={cn(
          "absolute inset-y-1 rounded-full z-0",
          theme === "dark" ? "bg-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.2)]" : "bg-white shadow-sm",
          dims.thumb
        )}
        animate={{ x: theme === "dark" ? dims.x : 0 }}
        transition={{ type: "spring", stiffness: 400, damping: 35 }}
      />

      <div className="relative z-10 flex items-center justify-between w-full px-1">
        {/* Sun Icon */}
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className={cn(
            "w-3.5 h-3.5 transition-colors duration-500",
            theme === "light" ? "text-emerald-600" : "text-white/30"
          )}
        >
          <path
            d="M12 3V4M12 20V21M4 12H3M6.31412 6.31412L5.5 5.5M17.6859 6.31412L18.5 5.5M6.31412 17.69L5.5 18.5001M17.6859 17.69L18.5 18.5001M21 12H20M16 12C16 14.2091 14.2091 16 12 16C9.79086 16 8 14.2091 8 12C8 9.79086 9.79086 8 12 8C14.2091 8 16 9.79086 16 12Z"
            stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
          />
        </svg>

        {/* Moon Icon */}
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className={cn(
            "w-3.5 h-3.5 transition-colors duration-500",
            theme === "dark" ? "text-emerald-400" : "text-black/30"
          )}
        >
          <path
            d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"
            stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
          />
        </svg>
      </div>
    </motion.button>
  );
}
