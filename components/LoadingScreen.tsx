"use client";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useTheme } from "@/context/ThemeProvider";

export default function LoadingScreen() {
  const { theme } = useTheme();
  const [progress, setProgress] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const checkpoints = [
    "Calibrating experience",
    "Streaming motion",
    "Aligning interface",
  ];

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
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
        className="flex flex-col items-center gap-5"
      >
        <div
          className={`font-inter-tight text-xs uppercase tracking-[0.35em] ${
            theme === "light" ? "text-gray-500" : "text-gray-400"
          }`}
        >
          First Visit Initialization
        </div>
        <div
          key={Math.round(progress)}
          className={`font-inter-tight font-black text-[clamp(4rem,16vw,9rem)] ${
            theme === "light" ? "text-sky-600" : "text-white"
          } transition-colors duration-300 leading-none tabular-nums`}
        >
          {String(Math.round(progress)).padStart(2, "0")}
        </div>
        <div className="w-[260px] sm:w-[320px]">
          <div
            className={`h-px w-full ${
              theme === "light" ? "bg-gray-300/80" : "bg-white/15"
            }`}
          >
            <motion.div
              className="h-full bg-gradient-to-r from-sky-400 via-emerald-400 to-amber-300"
              animate={{ width: `${progress}%` }}
              transition={{ ease: "easeOut", duration: 0.25 }}
            />
          </div>
        </div>
        <div
          className={`font-inter-tight text-sm ${
            theme === "light" ? "text-gray-600" : "text-gray-300"
          }`}
        >
          {checkpoints[Math.min(checkpoints.length - 1, Math.floor(progress / 34))]}
        </div>
      </motion.div>
    </motion.div>
  );
}
