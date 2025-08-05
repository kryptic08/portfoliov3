import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { JetBrains_Mono } from "next/font/google";
import { useTheme } from "@/context/ThemeProvider";
import LoadingScreen from "./LoadingScreen";

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
});

interface IntroAnimationProps {
  onComplete: () => void;
  onSeventyFivePercent: () => void;
}

const greetings = ["Hello", "Kumusta", "Bonjour", "Hola"];

const IntroAnimation: React.FC<IntroAnimationProps> = ({
  onComplete,
  onSeventyFivePercent,
}) => {
  const { theme } = useTheme();
  const [currentGreeting, setCurrentGreeting] = useState(0);
  const [showCurtain, setShowCurtain] = useState(false);
  const [curtainComplete, setCurtainComplete] = useState(false);
  const [exitAnimation, setExitAnimation] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [criticalAssetsReady, setCriticalAssetsReady] = useState(false);
  const [shouldDisplayIntro, setShouldDisplayIntro] = useState(false);
  const [showLoadingScreen, setShowLoadingScreen] = useState(false);

  // Improved reload detection - only show on actual site reload/refresh
  useEffect(() => {
    if (typeof window === "undefined") return;

    const detectSiteReload = () => {
      // Multiple detection methods for better reliability
      const navigation = performance?.getEntriesByType?.(
        "navigation"
      )?.[0] as any;

      // Check if it's a reload type navigation
      const isReload = navigation?.type === "reload";

      // Check if page was accessed directly (not from navigation)
      const isDirectAccess =
        typeof document === "undefined" ||
        !document.referrer ||
        (typeof window !== "undefined" &&
          window.location &&
          window.location.origin &&
          typeof document !== "undefined" &&
          document.referrer &&
          new URL(document.referrer).origin !== window.location.origin);

      // Check session storage flag
      const hasSeenIntroThisSession =
        sessionStorage.getItem("introShownThisSession") === "true";

      // Only show intro if:
      // 1. It's a reload OR direct access to the homepage
      // 2. AND we haven't shown the intro this session
      // 3. AND we're on the homepage
      const isHomePage =
        typeof window !== "undefined" &&
        window.location &&
        window.location.pathname &&
        (window.location.pathname === "/" ||
          window.location.pathname === "/index");

      if (
        (isReload || (isDirectAccess && isHomePage)) &&
        !hasSeenIntroThisSession
      ) {
        console.log("Showing intro animation - site reload detected");
        setShouldDisplayIntro(true);
        setShowLoadingScreen(true); // Show loading screen first
        // Mark that we've shown the intro this session
        sessionStorage.setItem("introShownThisSession", "true");
      } else {
        console.log("Navigation detected - skipping intro animation");
        // Immediately complete without showing any animation
        setTimeout(() => {
          onComplete();
        }, 100);
      }
    };

    // Small delay to ensure all navigation detection is ready
    const timer = setTimeout(detectSiteReload, 50);
    return () => clearTimeout(timer);
  }, [onComplete]);

  // Wait for critical assets with a much shorter timeout
  useEffect(() => {
    if (typeof window === "undefined" || !shouldDisplayIntro) return;

    // If assets already loaded, start immediately
    if (window.criticalAssetsLoaded) {
      setShowLoadingScreen(false); // Hide loading screen
      setCriticalAssetsReady(true);
      return;
    }

    const handleAssetsLoaded = () => {
      console.log("Critical assets loaded event received in IntroAnimation");
      setShowLoadingScreen(false); // Hide loading screen
      setCriticalAssetsReady(true);
    };

    window.addEventListener("criticalAssetsLoaded", handleAssetsLoaded);

    // Very short fallback - only wait 800ms at most
    const timeout = setTimeout(() => {
      console.log("Animation timeout reached, starting anyway");
      setShowLoadingScreen(false); // Hide loading screen
      setCriticalAssetsReady(true);
    }, 800);

    return () => {
      window.removeEventListener("criticalAssetsLoaded", handleAssetsLoaded);
      clearTimeout(timeout);
    };
  }, [shouldDisplayIntro]);

  // Ensure immediate start once critical assets are loaded
  useEffect(() => {
    if (!criticalAssetsReady || !shouldDisplayIntro) return;

    // Mark component as ready immediately once assets are loaded
    setIsReady(true);

    // Request animation frame to start as soon as possible
    requestAnimationFrame(() => {
      if (currentGreeting === 0) {
        // Force immediate render of first greeting
        document.body.classList.add("intro-started");
      }
    });
  }, [criticalAssetsReady, currentGreeting, shouldDisplayIntro]);

  // FASTER text animations - only start after assets are loaded
  useEffect(() => {
    if (!isReady || !criticalAssetsReady || !shouldDisplayIntro) return;

    if (currentGreeting < greetings.length) {
      const timer = setTimeout(() => {
        setCurrentGreeting(currentGreeting + 1);
      }, 300); // MUCH FASTER - reduced from 500ms to 300ms
      return () => clearTimeout(timer);
    } else if (!showCurtain) {
      // Start the curtain animation after all greetings
      setShowCurtain(true);
    }
  }, [
    currentGreeting,
    showCurtain,
    isReady,
    criticalAssetsReady,
    shouldDisplayIntro,
  ]);

  // FASTER curtain show timing
  useEffect(() => {
    if (showCurtain && !exitAnimation && shouldDisplayIntro) {
      const timer = setTimeout(() => {
        onSeventyFivePercent(); // Notify parent that animation is at 75%
        setExitAnimation(true);
      }, 500); // Even faster show period - reduced from 600ms to 500ms
      return () => clearTimeout(timer);
    }
  }, [showCurtain, exitAnimation, shouldDisplayIntro, onSeventyFivePercent]);

  // FASTER completion timing
  useEffect(() => {
    if (exitAnimation && !curtainComplete) {
      const timer = setTimeout(() => {
        setCurtainComplete(true);
        // Ensure page is at top before completing and unlock scroll
        window.scrollTo(0, 0);
        document.body.style.overflow = "";
        document.body.style.height = "";
        document.documentElement.style.overflow = "";
        onComplete(); // Notify parent component that intro is complete
      }, 700); // Faster exit - reduced from 800ms to 700ms
      return () => clearTimeout(timer);
    }
  }, [exitAnimation, curtainComplete, onComplete]);

  // Lock scroll during intro animation
  useEffect(() => {
    if (shouldDisplayIntro && !curtainComplete) {
      // Lock body scroll
      document.body.style.overflow = "hidden";
      document.body.style.height = "100vh";
      document.documentElement.style.overflow = "hidden";

      // Ensure we're at the top
      window.scrollTo(0, 0);

      return () => {
        // Unlock scroll when intro completes
        document.body.style.overflow = "";
        document.body.style.height = "";
        document.documentElement.style.overflow = "";
        window.scrollTo(0, 0); // Ensure we're still at top when unlocking
      };
    }
  }, [shouldDisplayIntro, curtainComplete]);

  // FASTER text animation transitions
  const textVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.2, // Faster - reduced from 0.3 to 0.2
        ease: [0.1, 0.6, 0.2, 1],
      },
    },
    exit: {
      opacity: 0,
      y: -20,
      transition: {
        duration: 0.15, // Faster - reduced from 0.2 to 0.15
        ease: [0.1, 0.6, 0.2, 1],
      },
    },
  };

  // IMPROVED container animation with faster staggering
  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: 0.08, // Faster stagger
        delayChildren: 0.05, // Less delay
      },
    },
    exit: {
      transition: {
        staggerChildren: 0.05, // Faster exit stagger
        staggerDirection: 1, // Changed to forward direction for exit
        delayChildren: 0.05, // Less delay
      },
    },
  };

  // IMPROVED curtain slide animation - more dramatic
  const curtainVariants = {
    hidden: { top: "-100%", height: "100%" },
    visible: (i: number) => ({
      top: "0%",
      height: "100%",
      transition: {
        duration: 0.3, // Faster animation
        delay: i * 0.08, // Sequential with less delay between
        ease: [0.25, 0.46, 0.45, 0.94],
      },
    }),
    exit: (i: number) => ({
      top: "100%", // Slide down and out
      transition: {
        duration: 0.4,
        delay: i * 0.06, // Sequential exit with less delay
        ease: [0.25, 0.46, 0.45, 0.94],
      },
    }),
  };

  // REDUCED number of stripes from 12 to exactly 5
  const numberOfStripes = 5;
  const stripes = Array.from({ length: numberOfStripes });

  // Show loading screen if we should display intro but assets aren't ready
  if (shouldDisplayIntro && showLoadingScreen) {
    return <LoadingScreen />;
  }

  // If we shouldn't display the intro or if it's completed, return null
  if (!shouldDisplayIntro || curtainComplete) return null;

  // If nothing has loaded yet, return an empty div to not flash content
  if (!criticalAssetsReady && !isReady) {
    return (
      <div
        className={`fixed inset-0 ${
          theme === "light" ? "bg-indigo-50" : "bg-gray-950"
        } z-[100]`}
      ></div>
    );
  }

  return (
    <motion.div
      className={`fixed inset-0 flex items-center justify-center ${
        theme === "light" ? "bg-indigo-50" : "bg-gray-950"
      } z-[100]`}
      animate={exitAnimation ? { opacity: 0 } : { opacity: 1 }}
      transition={{ duration: 0.4, delay: 0.3 }} // Faster fade - reduced timing
      style={{
        // Ensure intro covers everything
        position: "fixed",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        zIndex: 9999,
      }}
    >
      {/* Greeting animations */}
      <AnimatePresence mode="wait">
        {currentGreeting < greetings.length && (
          <motion.div
            key={currentGreeting}
            className={`${jetbrains.className} ${
              theme === "light"
                ? "text-indigo-900 drop-shadow-md"
                : "text-white"
            } text-4xl sm:text-6xl md:text-7xl lg:text-8xl`}
            variants={textVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            {greetings[currentGreeting]}
          </motion.div>
        )}
      </AnimatePresence>

      {/* IMPROVED stripe curtain animation - with theme-appropriate colors */}
      {showCurtain && (
        <motion.div
          className="absolute inset-0 flex"
          variants={containerVariants}
          initial="hidden"
          animate={exitAnimation ? "exit" : "visible"}
        >
          {stripes.map((_, index) => (
            <motion.div
              key={index}
              className="flex-1 overflow-hidden"
              custom={index}
              variants={curtainVariants}
              style={{
                position: "relative",
                borderRight:
                  index < numberOfStripes - 1
                    ? theme === "light"
                      ? "1px solid rgba(99, 102, 241, 0.3)" // Indigo border for light theme
                      : "1px solid rgba(60, 80, 120, 0.2)" // Dark theme border
                    : "none",
                zIndex: 100 - index,
                backgroundColor:
                  theme === "light"
                    ? index % 2 === 0
                      ? "#EEF2FF" // Indigo-50
                      : "#E0E7FF" // Indigo-100
                    : index % 2 === 0
                    ? "#0a0f1d"
                    : "#060a14",
              }}
            >
              {/* Rectangle element that slides down - with theme-appropriate gradient */}
              <motion.div
                className="absolute inset-0 w-full"
                style={{
                  boxShadow:
                    index === 0
                      ? theme === "light"
                        ? "0px 0px 20px rgba(99, 102, 241, 0.35)" // Indigo shadow for light theme
                        : "0px 0px 15px rgba(15, 30, 90, 0.4)" // Dark theme shadow
                      : "none",
                  background:
                    theme === "light"
                      ? `linear-gradient(to bottom, ${
                          index % 2 === 0 ? "#C7D2FE" : "#A5B4FC"
                        }, ${index % 2 === 0 ? "#EEF2FF" : "#E0E7FF"})` // Indigo gradient for light mode
                      : `linear-gradient(to bottom, ${
                          index % 2 === 0 ? "#080d1a" : "#060a14"
                        }, ${index % 2 === 0 ? "#0c1836" : "#091428"})`,
                }}
              />
            </motion.div>
          ))}
        </motion.div>
      )}
    </motion.div>
  );
};

export default IntroAnimation;
