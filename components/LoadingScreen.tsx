"use client";
import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { DotLottieReact } from "@lottiefiles/dotlottie-react";

export default function LoadingScreen() {
  const [progress, setProgress] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [loadingText, setLoadingText] = useState("Loading assets");
  const [loadingTooLong, setLoadingTooLong] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // Track if animation is playing to avoid performance issues
  const animatingRef = useRef(false);

  // Detect mobile devices
  useEffect(() => {
    setIsMobile(
      window.innerWidth < 768 ||
        /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
          navigator.userAgent
        )
    );

    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    // Initial fast progress to show something is happening
    const timer = setTimeout(() => {
      setProgress(30); // Jump to 30% quickly
    }, 300);

    // Simulate loading progress
    const interval = setInterval(
      () => {
        setProgress((prev) => {
          if (prev >= 90) {
            clearInterval(interval);
            return 90; // Cap at 90% until actual load completes
          }
          return prev + Math.random() * 10;
        });

        // Only update text if we're not currently animating (for performance)
        if (!animatingRef.current) {
          animatingRef.current = true;

          // Update loading text faster on mobile (500ms vs 1000ms)
          const updateInterval = isMobile ? 500 : 1000;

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
      isMobile ? 600 : 1000
    ); // Faster interval on mobile

    // Listen for the criticalAssetsLoaded event
    const handleAssetsLoaded = () => {
      setProgress(100);
      setTimeout(() => {
        setIsVisible(false);
      }, 500);
    };

    window.addEventListener("criticalAssetsLoaded", handleAssetsLoaded);

    // Check if loading is taking too long - faster on mobile
    const longLoadTimer = setTimeout(
      () => {
        setLoadingTooLong(true);
      },
      isMobile ? 3000 : 4000
    );

    // Failsafe - hide after 8 seconds max even if assets aren't loaded
    const failsafe = setTimeout(
      () => {
        setProgress(100);
        setTimeout(() => setIsVisible(false), 500);
      },
      isMobile ? 6000 : 8000
    ); // Faster timeout on mobile

    return () => {
      clearInterval(interval);
      clearTimeout(timer);
      clearTimeout(longLoadTimer);
      clearTimeout(failsafe);
      window.removeEventListener("criticalAssetsLoaded", handleAssetsLoaded);
    };
  }, [isMobile]);

  if (!isVisible) return null;

  return (
    <motion.div
      className="fixed inset-0 bg-gray-950 z-[1000] flex flex-col justify-center items-center"
      initial={{ opacity: 1 }}
      animate={{ opacity: progress === 100 ? 0 : 1 }}
      transition={{ duration: 0.5 }}
    >
      <div className="relative flex flex-col items-center justify-center">
        {/* Lottie Animation - adjusted for visibility */}
        <div className="mb-6 w-64 h-64 flex items-center justify-center">
          <DotLottieReact
            src="https://lottie.host/198fc033-63f2-4c3b-809d-1e757c0e28e1/pbtSsgwAAG.lottie"
            loop
            autoplay
            style={{ width: "100%", height: "100%" }}
          />
        </div>

        {/* Loading text with animation - simplified for mobile */}
        <motion.div
          className="mt-4 text-center"
          animate={{ opacity: [0.8, 1, 0.8] }}
          transition={{
            duration: isMobile ? 1 : 1.5,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          {/* Simplified text animation for mobile */}
          {isMobile ? (
            <motion.p
              className="text-gray-300 text-sm md:text-base font-medium"
              key={loadingText} // Key ensures animation triggers on text change
              initial={{ opacity: 0.7, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              {loadingText}
              <motion.span
                animate={{ opacity: [0, 1, 0] }}
                transition={{ duration: 0.8, repeat: Infinity }}
              >
                ...
              </motion.span>
            </motion.p>
          ) : (
            // Full letter animation for desktop
            <motion.p
              className="text-gray-300 text-sm md:text-base font-medium"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
            >
              {loadingText.split("").map((char, i) => (
                <motion.span
                  key={`${char}-${i}`}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.2,
                    delay: i * 0.02,
                    ease: "easeOut",
                  }}
                >
                  {char}
                </motion.span>
              ))}
              <motion.span
                animate={{ opacity: [0, 1, 0] }}
                transition={{ duration: 0.8, repeat: Infinity }}
              >
                ...
              </motion.span>
            </motion.p>
          )}

          {/* Show additional message if loading takes too long */}
          {loadingTooLong && (
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="text-gray-500 text-xs mt-2"
            >
              Still working on it... hang tight!
              <br />
              This might take a moment on slower connections.
            </motion.p>
          )}
        </motion.div>

        {/* Progress percentage with optimized animation */}
        <motion.div
          className="mt-2 flex items-center justify-center gap-1"
          animate={{ opacity: isMobile ? 1 : [0.7, 1, 0.7] }}
          transition={isMobile ? {} : { duration: 2, repeat: Infinity }}
        >
          <motion.span
            key={Math.round(progress)}
            initial={isMobile ? { opacity: 1 } : { scale: 0.8, opacity: 0.7 }}
            animate={isMobile ? { opacity: 1 } : { scale: 1, opacity: 1 }}
            transition={{ duration: isMobile ? 0.1 : 0.3 }}
            className="text-xs text-white font-medium"
          >
            {Math.round(progress)}%
          </motion.span>
        </motion.div>
      </div>
    </motion.div>
  );
}
