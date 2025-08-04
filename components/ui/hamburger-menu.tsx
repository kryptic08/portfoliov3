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
      className={`relative z-[200] p-2 rounded-lg transition-colors duration-300 ${
        theme === "light"
          ? "text-gray-700 hover:bg-gray-100"
          : "text-gray-200 hover:bg-gray-800"
      }`}
      whileTap={{ scale: 0.95 }}
      aria-label="Toggle menu"
    >
      <Menu size={20} />
    </motion.button>
  );
};
