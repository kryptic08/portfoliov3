"use client";
import React, { useState } from "react";
import { motion } from "framer-motion";
import { useTheme } from "@/context/ThemeProvider";

interface HamburgerMenuProps {
  onToggle?: () => void;
}

export function HamburgerMenu({ onToggle }: HamburgerMenuProps) {
  const { theme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);

  const toggleMenu = () => {
    setIsOpen(!isOpen);
    if (onToggle) {
      onToggle();
    }
  };

  const lineVariants = {
    closed: { rotate: 0, y: 0, opacity: 1 },
    open: (i: number) => ({
      rotate: i === 0 ? 45 : i === 2 ? -45 : 0,
      y: i === 0 ? 8 : i === 2 ? -8 : 0,
      opacity: i === 1 ? 0 : 1,
    }),
  };

  return (
    <motion.button
      onClick={toggleMenu}
      className={`relative z-[200] w-10 h-10 flex flex-col items-center justify-center rounded-full border transition-all duration-500 overflow-hidden ${
        theme === "light" 
          ? "border-gray-200 bg-white/50 hover:bg-white text-gray-900 shadow-sm" 
          : "border-emerald-500/20 bg-black/40 hover:emerald-500/10 text-white shadow-lg shadow-emerald-500/5"
      }`}
      whileTap={{ scale: 0.9 }}
      whileHover={{ scale: 1.05 }}
      aria-label="Toggle menu"
    >
      <div className="flex flex-col gap-1.5">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            custom={i}
            variants={lineVariants}
            animate={isOpen ? "open" : "closed"}
            transition={{ duration: 0.3, ease: "anticipate" }}
            className={`w-5 h-0.5 rounded-full ${
              theme === "light" ? "bg-gray-800" : "bg-white"
            }`}
          />
        ))}
      </div>
      
      {/* Glow effect for dark mode */}
      {theme === "dark" && (
        <div className="absolute inset-0 bg-emerald-500/5 opacity-0 hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
      )}
    </motion.button>
  );
}
