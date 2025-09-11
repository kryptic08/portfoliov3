"use client";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useTheme } from "@/context/ThemeProvider";

export default function LoadingScreen() {
  const { theme } = useTheme();
  const [progress, setProgress] = useState(0);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    let animationFrameId: number;
    const startTime = Date.now();
    const duration = 4000; // 4 seconds to reach ~99%

    const updateProgress = () => {
      const elapsedTime = Date.now() - startTime;
      const newProgress = Math.min(99, (elapsedTime / duration) * 100);
      setProgress(newProgress);
      if (newProgress < 99) {
        animationFrameId = requestAnimationFrame(updateProgress);
      }
    };

    animationFrameId = requestAnimationFrame(updateProgress);

    const handleAssetsLoaded = () => {
      cancelAnimationFrame(animationFrameId);
      setProgress(100);
      setTimeout(() => setIsVisible(false), 500);
    };

    window.addEventListener("criticalAssetsLoaded", handleAssetsLoaded);

    const failsafe = setTimeout(() => {
      if (progress < 100) {
        handleAssetsLoaded();
      }
    }, 5000);

    return () => {
      cancelAnimationFrame(animationFrameId);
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