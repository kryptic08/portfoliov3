"use client";
import React, { useState, useEffect } from "react";
import { Menu } from "lucide-react";
import { motion } from "framer-motion";
import { useTheme } from "@/context/ThemeProvider";

interface HamburgerMenuProps {
  onToggle?: () => void;
}

export const HamburgerMenu = ({ onToggle }: HamburgerMenuProps) => {
  const { theme } = useTheme();

  const toggleMenu = () => {
    if (onToggle) {
      onToggle();
    }
  };

  return (
    <motion.button
      onClick={toggleMenu}
      className={`relative z-[200] p-2 rounded-full border border-gray-600/20 dark:border-gray-300 transition-colors duration-300 ${
        theme === "light" ? "text-gray-700 " : "text-gray-200 "
      }`}
      whileTap={{ scale: 0.95 }}
      aria-label="Toggle menu"
    >
      <Menu size={30} />
    </motion.button>
  );
};
