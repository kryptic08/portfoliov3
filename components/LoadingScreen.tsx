"use client";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useTheme } from "@/context/ThemeProvider";

export default function LoadingScreen() {
  const { theme } = useTheme();
  const [progress, setProgress] = useState(0);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    // Simulate loading progress
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setTimeout(() => setIsVisible(false), 500);
          return 100;
        }
        return prev + Math.random() * 5;
      });
    }, 100);

    // Listen for the criticalAssetsLoaded event
    const handleAssetsLoaded = () => {
      setProgress(100);
      setTimeout(() => setIsVisible(false), 500);
    };

    window.addEventListener("criticalAssetsLoaded", handleAssetsLoaded);

    // Failsafe
    const failsafe = setTimeout(() => {
      setProgress(100);
      setTimeout(() => setIsVisible(false), 500);
    }, 5000);

    return () => {
      clearInterval(interval);
      clearTimeout(failsafe);
      window.removeEventListener("criticalAssetsLoaded", handleAssetsLoaded);
    };
  }, []);

  if (!isVisible) return null;

  return (
    <motion.div
      className={`fixed inset-0 ${
        theme === "light" ? "bg-white" : "bg-gray-950"
      } z-[1000] flex items-center justify-center transition-colors duration-300`}
      initial={{ opacity: 1 }}
      animate={{ opacity: progress === 100 ? 0 : 1 }}
      transition={{ duration: 0.5 }}
    >
      <motion.div
        key={Math.round(progress)}
        initial={{ scale: 0.8, opacity: 0.7 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        className={`font-inter-tight font-black text-9xl ${
          theme === "light" ? "text-indigo-600" : "text-white"
        } transition-colors duration-300 leading-none`}
      >
        {Math.round(progress)}
      </motion.div>
    </motion.div>
  );
}
