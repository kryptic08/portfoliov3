"use client";
import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import dynamic from "next/dynamic";
import { useTheme } from "@/context/ThemeProvider";

// Dynamic import for DotLottieReact to avoid SSR issues
const DotLottieReact = dynamic(
  () =>
    import("@lottiefiles/dotlottie-react").then((mod) => ({
      default: mod.DotLottieReact,
    })),
  {
    ssr: false,
    loading: () => (
      <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
    ),
  }
);

export default function LoadingScreen() {
  const { theme } = useTheme();
  const [progress, setProgress] = useState(5); // Start with 5% instead of 0
  const [isVisible, setIsVisible] = useState(true);
  const [loadingText, setLoadingText] = useState("Loading assets");
  const [loadingTooLong, setLoadingTooLong] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [isClient, setIsClient] = useState(false);

  // Track if animation is playing to avoid performance issues
  const animatingRef = useRef(false);

  // Client-side detection
  useEffect(() => {
    setIsClient(true);
  }, []);

  // Detect mobile devices immediately
  useEffect(() => {
    // Run this immediately before first render
    const checkMobile = () =>
      window.innerWidth < 768 ||
      /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
        navigator.userAgent
      );

    setIsMobile(checkMobile());

    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    // Show progress immediately - no delay
    setProgress(30);

    // Simulate loading progress - 1.75x faster and start immediately
    const interval = setInterval(
      () => {
        setProgress((prev) => {
          if (prev >= 90) {
            clearInterval(interval);
            return 90; // Cap at 90% until actual load completes
          }
          return prev + Math.random() * 15; // Increased progress rate (from 10 to 15)
        });

        // Only update text if we're not currently animating (for performance)
        if (!animatingRef.current) {
          animatingRef.current = true;

          // Update loading text faster - 1.75x faster
          const updateInterval = isMobile ? 285 : 571; // Reduced from 500/1000ms

          // More efficient text updates to avoid performance issues
          setTimeout(() => {
            setLoadingText((text) => {
              const texts = [
                "Loading assets",
                "Loading resources",
                "Fetching data",
                "Calling all autobots",
                "Asking for help",
              ];
              const currentIndex = texts.indexOf(text);
              let newIndex;
              do {
                newIndex = Math.floor(Math.random() * texts.length);
              } while (newIndex === currentIndex && texts.length > 1);

              animatingRef.current = false;
              return texts[newIndex];
            });
          }, updateInterval);
        }
      },
      isMobile ? 343 : 571 // Reduced from 600/1000ms - 1.75x faster
    );

    // Listen for the criticalAssetsLoaded event
    const handleAssetsLoaded = () => {
      setProgress(100);
      setTimeout(() => {
        setIsVisible(false);
      }, 285); // Reduced from 500ms - 1.75x faster
    };

    window.addEventListener("criticalAssetsLoaded", handleAssetsLoaded);

    // Check if loading is taking too long - 1.75x faster
    const longLoadTimer = setTimeout(
      () => {
        setLoadingTooLong(true);
      },
      isMobile ? 1714 : 2285 // Reduced from 3000/4000ms
    );

    // Failsafe - hide after shorter max time even if assets aren't loaded - 1.75x faster
    const failsafe = setTimeout(
      () => {
        setProgress(100);
        setTimeout(() => setIsVisible(false), 285); // Reduced from 500ms
      },
      isMobile ? 3429 : 4571 // Reduced from 6000/8000ms
    );

    return () => {
      clearInterval(interval);
      clearTimeout(longLoadTimer);
      clearTimeout(failsafe);
      window.removeEventListener("criticalAssetsLoaded", handleAssetsLoaded);
    };
  }, [isMobile]);

  if (!isVisible) return null;

  return (
    <motion.div
      className={`fixed inset-0 ${
        theme === "light" ? "bg-indigo-50" : "bg-gray-950"
      } z-[1000] flex flex-col justify-center items-center transition-colors duration-300`}
      initial={{ opacity: 1 }} // Start fully visible
      animate={{ opacity: progress === 100 ? 0 : 1 }}
      transition={{ duration: 0.3 }} // Reduced from 0.5s
    >
      <div className="relative flex flex-col items-center justify-center px-4">
        {/* Lottie Animation - smaller on mobile */}
        <div
          className={`mb-4 ${
            isMobile ? "w-40 h-40" : "w-64 h-64"
          } flex items-center justify-center`}
        >
          <div
            className={`w-full h-full ${
              theme === "light" ? "invert" : ""
            } transition-all duration-300`}
          >
            {isClient ? (
              <DotLottieReact
                src="https://lottie.host/198fc033-63f2-4c3b-809d-1e757c0e28e1/pbtSsgwAAG.lottie"
                loop
                autoplay
                speed={1.75} // Speed up the animation by 1.75x
                style={{ width: "100%", height: "100%" }}
              />
            ) : (
              <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
            )}
          </div>
        </div>

        {/* Loading text with animation - smaller margins on mobile */}
        <motion.div
          className={`${isMobile ? "mt-2" : "mt-4"} text-center`}
          animate={{ opacity: [0.8, 1, 0.8] }}
          transition={{
            duration: isMobile ? 0.57 : 0.86, // Reduced from 1/1.5s
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          {/* Simplified text animation for mobile */}
          {isMobile ? (
            <motion.p
              className={`${
                theme === "light" ? "text-indigo-800" : "text-gray-300"
              } text-xs font-medium transition-colors duration-300`}
              key={loadingText} // Key ensures animation triggers on text change
              initial={{ opacity: 0.7, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.11 }} // Reduced from 0.2s
            >
              {loadingText}
              <motion.span
                animate={{ opacity: [0, 1, 0] }}
                transition={{ duration: 0.46, repeat: Infinity }} // Reduced from 0.8s
              >
                ...
              </motion.span>
            </motion.p>
          ) : (
            // Full letter animation for desktop
            <motion.p
              className={`${
                theme === "light" ? "text-indigo-800" : "text-gray-300"
              } text-sm md:text-base font-medium transition-colors duration-300`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.17 }} // Reduced from 0.3s
            >
              {loadingText.split("").map((char, i) => (
                <motion.span
                  key={`${char}-${i}`}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.11, // Reduced from 0.2s
                    delay: i * 0.01, // Reduced from 0.02s
                    ease: "easeOut",
                  }}
                >
                  {char}
                </motion.span>
              ))}
              <motion.span
                animate={{ opacity: [0, 1, 0] }}
                transition={{ duration: 0.46, repeat: Infinity }} // Reduced from 0.8s
              >
                ...
              </motion.span>
            </motion.p>
          )}

          {/* Show additional message if loading takes too long - smaller on mobile */}
          {loadingTooLong && (
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.29 }} // Reduced from 0.5s
              className={`${
                theme === "light" ? "text-indigo-500" : "text-gray-500"
              } ${
                isMobile ? "text-[10px] mt-1" : "text-xs mt-2"
              } transition-colors duration-300`}
            >
              Still working on it... hang tight!
              {!isMobile && (
                <>
                  <br />
                  This might take a moment on slower connections.
                </>
              )}
            </motion.p>
          )}
        </motion.div>

        {/* Progress percentage - smaller on mobile */}
        <motion.div
          className={`${
            isMobile ? "mt-1" : "mt-2"
          } flex items-center justify-center gap-1`}
          animate={{ opacity: isMobile ? 1 : [0.7, 1, 0.7] }}
          transition={isMobile ? {} : { duration: 1.14, repeat: Infinity }} // Reduced from 2s
        >
          <motion.span
            key={Math.round(progress)}
            initial={isMobile ? { opacity: 1 } : { scale: 0.8, opacity: 0.7 }}
            animate={isMobile ? { opacity: 1 } : { scale: 1, opacity: 1 }}
            transition={{ duration: isMobile ? 0.06 : 0.17 }} // Reduced from 0.1/0.3s
            className={`${isMobile ? "text-[10px]" : "text-xs"} ${
              theme === "light"
                ? "text-indigo-900 font-semibold"
                : "text-white font-medium"
            } transition-colors duration-300`}
          >
            {Math.round(progress)}%
          </motion.span>
        </motion.div>
      </div>
    </motion.div>
  );
}
