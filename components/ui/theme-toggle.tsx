"use client";

import { useTheme } from "@/context/ThemeProvider";
import { motion } from "framer-motion";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import GlassSurface from "./glass-surface";

interface ThemeToggleProps {
  className?: string;
}

export function ThemeToggle({ className = "" }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    setMounted(true);

    // Check if device is mobile
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    // Initial check
    checkMobile();

    // Add resize listener
    window.addEventListener("resize", checkMobile);

    return () => {
      window.removeEventListener("resize", checkMobile);
    };
  }, []);

  if (!mounted) {
    return <div className={`h-7 w-14 md:h-8 md:w-20 ${className}`}></div>;
  }

  // Smaller dimensions for mobile
  const dimensions = isMobile
    ? { width: "w-12", thumbWidth: "w-5", xOffset: "28px" }
    : { width: "w-16", thumbWidth: "w-7", xOffset: "36px" };

  return (
    <motion.button
      className={cn(
        `relative h-7 md:h-8 ${dimensions.width} rounded-full overflow-hidden border shadow-sm transition-colors cursor-pointer`,
        theme === "dark"
          ? "bg-gray-800/90 border-gray-700"
          : "bg-white/90 border-gray-200",
        className
      )}
      onClick={toggleTheme}
      whileTap={{ scale: 0.97 }}
      aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
    >
      {/* Light/Dark Background */}
      <motion.div
        className={cn(
          "absolute inset-0 transition-colors",
          theme === "dark" ? "bg-gray-800/90" : "bg-white/90"
        )}
      />

      {/* Icon on left side - Moon */}
      <GlassSurface
        className="p-10 scale-150 z-10 visible hover:scale-105 transition-transform duration-200 ease-in-out"
        width={10}
        height={10}
        borderWidth={0.0103}
        opacity={90}
        blueOffset={10}
      >
        <div className="absolute left-1.5 md:left-2.5 top-1/2 -translate-y-1/2 h-4 md:h-5 w-4 md:w-5 flex items-center justify-center opacity-40">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="h-3 md:h-4 w-3 md:w-4"
          >
            <path
              d="M3.32031 11.6835C3.32031 16.6541 7.34975 20.6835 12.3203 20.6835C16.1075 20.6835 19.3483 18.3443 20.6768 15.032C19.6402 15.4486 18.5059 15.6834 17.3203 15.6834C12.3497 15.6834 8.32031 11.654 8.32031 6.68342C8.32031 5.50338 8.55165 4.36259 8.96453 3.32996C5.65605 4.66028 3.32031 7.89912 3.32031 11.6835Z"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-blue-400"
            />
          </svg>
        </div>

        {/* Icon on right side - Sun */}
        <div className="absolute right-1.5 md:right-2.5 top-1/2 -translate-y-1/2 h-4 md:h-5 w-4 md:w-5 flex items-center justify-center opacity-40">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="h-3 md:h-4 w-3 md:w-4"
          >
            <path
              d="M12 3V4M12 20V21M4 12H3M6.31412 6.31412L5.5 5.5M17.6859 6.31412L18.5 5.5M6.31412 17.69L5.5 18.5001M17.6859 17.69L18.5 18.5001M21 12H20M16 12C16 14.2091 14.2091 16 12 16C9.79086 16 8 14.2091 8 12C8 9.79086 9.79086 8 12 8C14.2091 8 16 9.79086 16 12Z"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-orange-400"
            />
          </svg>
        </div>
      </GlassSurface>

      {/* Sliding Indicator */}
      <motion.div
        className={cn(
          `absolute top-0.5 bottom-0.5 ${dimensions.thumbWidth} rounded-full flex items-center justify-center`,
          theme === "dark" ? "bg-gray-700" : "bg-white",
          "shadow-sm border border-gray-200/10"
        )}
        initial={false}
        animate={{
          x: theme === "dark" ? 0 : dimensions.xOffset,
        }}
        transition={{
          type: "spring",
          stiffness: 350,
          damping: 30,
          mass: 1,
        }}
      >
        {/* Active icon inside slider */}
        <motion.div
          className="h-4 md:h-5 w-4 md:w-5 flex items-center justify-center"
          initial={false}
        >
          {theme === "dark" ? (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="h-3 md:h-4 w-3 md:w-4"
            >
              <path
                d="M3.32031 11.6835C3.32031 16.6541 7.34975 20.6835 12.3203 20.6835C16.1075 20.6835 19.3483 18.3443 20.6768 15.032C19.6402 15.4486 18.5059 15.6834 17.3203 15.6834C12.3497 15.6834 8.32031 11.654 8.32031 6.68342C8.32031 5.50338 8.55165 4.36259 8.96453 3.32996C5.65605 4.66028 3.32031 7.89912 3.32031 11.6835Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-blue-400"
              />
            </svg>
          ) : (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="h-3 md:h-4 w-3 md:w-4"
            >
              <path
                d="M12 3V4M12 20V21M4 12H3M6.31412 6.31412L5.5 5.5M17.6859 6.31412L18.5 5.5M6.31412 17.69L5.5 18.5001M17.6859 17.69L18.5 18.5001M21 12H20M16 12C16 14.2091 14.2091 16 12 16C9.79086 16 8 14.2091 8 12C8 9.79086 9.79086 8 12 8C14.2091 8 16 9.79086 16 12Z"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-yellow-400"
              />
            </svg>
          )}
        </motion.div>
      </motion.div>
    </motion.button>
  );
}
