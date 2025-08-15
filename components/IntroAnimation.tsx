import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Inter_Tight } from "next/font/google";
import { useTheme } from "@/context/ThemeProvider";
import LoadingScreen from "./LoadingScreen";

const inter = Inter_Tight({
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
  const [videoAssetsLoaded, setVideoAssetsLoaded] = useState(false);
  const [allAssetsReady, setAllAssetsReady] = useState(false);

  // Check for video asset readiness
  useEffect(() => {
    if (typeof window === "undefined") return;

    const checkVideoAssets = async () => {
      try {
        // Create a temporary video element to test if the video can load
        const testVideo = document.createElement("video");
        testVideo.preload = "metadata";
        testVideo.muted = true;

        const videoSources = [
          "/lottie-scroll/Solo 3 seconds.webm",
          "https://video.kirbycope.com/Public/Mefall.webm",
        ];

        let videoLoaded = false;

        for (const src of videoSources) {
          testVideo.src = src;

          try {
            await new Promise((resolve, reject) => {
              const timeout = setTimeout(
                () => reject(new Error("Timeout")),
                3000
              );

              testVideo.onloadedmetadata = () => {
                clearTimeout(timeout);
                videoLoaded = true;
                resolve(true);
              };

              testVideo.onerror = () => {
                clearTimeout(timeout);
                reject(new Error("Video load error"));
              };

              testVideo.load();
            });

            if (videoLoaded) break;
          } catch (error) {
            console.warn(`Failed to load video: ${src}`, error);
          }
        }

        setVideoAssetsLoaded(true);
        testVideo.remove();
      } catch (error) {
        console.warn("Video asset check failed, continuing anyway:", error);
        // Continue anyway after timeout
        setTimeout(() => setVideoAssetsLoaded(true), 1000);
      }
    };

    checkVideoAssets();
  }, []);

  // Improved reload detection - only show on actual site reload/refresh
  useEffect(() => {
    if (typeof window === "undefined") return;

    const detectSiteReload = () => {
      const navigation = performance?.getEntriesByType?.(
        "navigation"
      )?.[0] as any;

      const isReload = navigation?.type === "reload";

      const isDirectAccess =
        typeof document === "undefined" ||
        !document.referrer ||
        (typeof window !== "undefined" &&
          window.location &&
          window.location.origin &&
          typeof document !== "undefined" &&
          document.referrer &&
          new URL(document.referrer).origin !== window.location.origin);

      const hasSeenIntroThisSession =
        sessionStorage.getItem("introShownThisSession") === "true";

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
        setShouldDisplayIntro(true);
        setShowLoadingScreen(true);
        sessionStorage.setItem("introShownThisSession", "true");
      } else {
        setTimeout(() => {
          onComplete();
        }, 100);
      }
    };

    const timer = setTimeout(detectSiteReload, 50);
    return () => clearTimeout(timer);
  }, [onComplete]);

  // Check if all assets are ready
  useEffect(() => {
    if (typeof window === "undefined" || !shouldDisplayIntro) return;

    const checkAllAssetsReady = () => {
      const basicAssetsReady = (window as any).criticalAssetsLoaded || false;

      if (basicAssetsReady && videoAssetsLoaded) {
        setAllAssetsReady(true);
        setShowLoadingScreen(false);
        setCriticalAssetsReady(true);
        return true;
      }
      return false;
    };

    if (checkAllAssetsReady()) return;

    const handleAssetsLoaded = () => {
      if (videoAssetsLoaded) {
        setAllAssetsReady(true);
        setShowLoadingScreen(false);
        setCriticalAssetsReady(true);
      }
    };

    window.addEventListener("criticalAssetsLoaded", handleAssetsLoaded);

    // Extended timeout to ensure video assets are properly loaded
    const timeout = setTimeout(() => {
      console.warn("Assets loading timeout, proceeding anyway");
      setAllAssetsReady(true);
      setShowLoadingScreen(false);
      setCriticalAssetsReady(true);
    }, 5000);

    return () => {
      window.removeEventListener("criticalAssetsLoaded", handleAssetsLoaded);
      clearTimeout(timeout);
    };
  }, [shouldDisplayIntro, videoAssetsLoaded]);

  // Start greeting animation immediately when intro should display
  useEffect(() => {
    if (!shouldDisplayIntro) return;

    // Show curtain and start greeting animation immediately
    setShowCurtain(true);
    setIsReady(true);

    requestAnimationFrame(() => {
      if (currentGreeting === 0) {
        document.body.classList.add("intro-started");
      }
    });
  }, [shouldDisplayIntro, currentGreeting]);

  // Cycle through greetings continuously while waiting for assets
  useEffect(() => {
    if (!isReady || !showCurtain || !shouldDisplayIntro) return;

    // Continue cycling greetings even during loading
    if (!allAssetsReady || currentGreeting < greetings.length) {
      const timer = setTimeout(() => {
        setCurrentGreeting((prev) => {
          // If assets aren't ready, cycle back to beginning after last greeting
          if (!allAssetsReady && prev >= greetings.length - 1) {
            return 0;
          }
          // If assets are ready, proceed normally
          return prev + 1;
        });
      }, 220);
      return () => clearTimeout(timer);
    }
  }, [
    currentGreeting,
    showCurtain,
    isReady,
    shouldDisplayIntro,
    allAssetsReady,
  ]);

  // Trigger exit sequence only after assets are loaded AND greetings have completed
  useEffect(() => {
    if (
      showCurtain &&
      !exitAnimation &&
      shouldDisplayIntro &&
      allAssetsReady &&
      currentGreeting >= greetings.length
    ) {
      const timer = setTimeout(() => {
        onSeventyFivePercent();
        setExitAnimation(true);
      }, 300); // Shorter delay since assets are already loaded
      return () => clearTimeout(timer);
    }
  }, [
    showCurtain,
    exitAnimation,
    shouldDisplayIntro,
    onSeventyFivePercent,
    allAssetsReady,
    currentGreeting,
  ]);

  // Completion timing
  useEffect(() => {
    if (exitAnimation && !curtainComplete) {
      const timer = setTimeout(() => {
        setCurtainComplete(true);
        window.scrollTo(0, 0);
        document.body.style.overflow = "";
        document.body.style.height = "";
        document.documentElement.style.overflow = "";
        onComplete();
      }, 700);
      return () => clearTimeout(timer);
    }
  }, [exitAnimation, curtainComplete, onComplete]);

  // Lock scroll during intro animation
  useEffect(() => {
    if (shouldDisplayIntro && !curtainComplete) {
      document.body.style.overflow = "hidden";
      document.body.style.height = "100vh";
      document.documentElement.style.overflow = "hidden";
      window.scrollTo(0, 0);

      return () => {
        document.body.style.overflow = "";
        document.body.style.height = "";
        document.documentElement.style.overflow = "";
        window.scrollTo(0, 0);
      };
    }
  }, [shouldDisplayIntro, curtainComplete]);

  // Variants for premium "curtain breaks in middle" effect
  const curtainTopVariants = {
    initial: { y: 0 },
    hold: {
      y: 0,
      transition: { duration: 0.08 },
    },
    exit: {
      y: "-100%",
      transition: {
        duration: 0.7,
        ease: [0.16, 1, 0.3, 1], // smoother, more organic
      },
    },
  };

  const curtainBottomVariants = {
    initial: { y: 0 },
    hold: {
      y: 0,
      transition: { duration: 0.08 },
    },
    exit: {
      y: "100%",
      transition: {
        duration: 0.7,
        ease: [0.16, 1, 0.3, 1],
      },
    },
  };

  // Text split variants (masked halves)
  const textTopExit = {
    initial: { opacity: 1, y: 0, skewY: 0, filter: "blur(0px)" },
    exit: {
      opacity: 0.9,
      y: -48,
      skewY: -1.8,
      filter: "blur(0.6px)",
      transition: { duration: 0.6, ease: [0.2, 0.8, 0.2, 1] },
    },
  };

  const textBottomExit = {
    initial: { opacity: 1, y: 0, skewY: 0, filter: "blur(0px)" },
    exit: {
      opacity: 0.9,
      y: 48,
      skewY: 1.8,
      filter: "blur(0.6px)",
      transition: { duration: 0.6, ease: [0.2, 0.8, 0.2, 1] },
    },
  };

  // Make base fully transparent so reveal shows the real hero immediately (no solid overlay).
  const bgBase = "";

  const topGradient =
    theme === "light"
      ? "linear-gradient(to bottom, #E0E7FF, #EEF2FF)"
      : "linear-gradient(to bottom, #0a0f1d, #060a14)";

  const bottomGradient =
    theme === "light"
      ? "linear-gradient(to top, #E0E7FF, #EEF2FF)"
      : "linear-gradient(to top, #0a0f1d, #060a14)";

  // Show loading screen if we should display intro but assets aren't ready
  if (shouldDisplayIntro && (showLoadingScreen || !videoAssetsLoaded)) {
    return (
      <div className={`fixed inset-0 z-[100]`} style={{ zIndex: 9999 }}>
        {/* Render intro overlay with curtains and text even during loading */}
        <motion.div
          className="absolute inset-0 z-[110]"
          style={{ background: "transparent", pointerEvents: "none" }}
        />
        <div
          className="absolute inset-0 z-[120]"
          style={{ pointerEvents: "auto" }}
        >
          <LoadingScreen />
        </div>
      </div>
    );
  }

  if (!shouldDisplayIntro || curtainComplete) return null;

  const currentText = greetings[currentGreeting % greetings.length];

  return (
    <motion.div
      id="intro-overlay-root"
      className={`fixed inset-0 ${bgBase} z-[100]`}
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        zIndex: 9999,
        overflow: "hidden",
        pointerEvents: exitAnimation ? "none" : "auto",
        background: "transparent",
      }}
    >
      {/* Background loading indicator - subtle and non-intrusive */}
      {shouldDisplayIntro && !allAssetsReady && (
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-[105]">
          <motion.div
            className={`flex items-center gap-3 px-4 py-2 rounded-full backdrop-blur-sm ${
              theme === "light"
                ? "bg-white/20 text-indigo-900"
                : "bg-black/20 text-white"
            }`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1 }}
          >
            <div className="flex gap-1">
              {[0, 1, 2].map((i) => (
                <motion.div
                  key={i}
                  className={`w-2 h-2 rounded-full ${
                    theme === "light" ? "bg-indigo-600" : "bg-white"
                  }`}
                  animate={{
                    scale: [1, 1.2, 1],
                    opacity: [0.5, 1, 0.5],
                  }}
                  transition={{
                    duration: 1.2,
                    repeat: Infinity,
                    delay: i * 0.2,
                  }}
                />
              ))}
            </div>
            <span className="text-sm font-medium">Loading assets...</span>
          </motion.div>
        </div>
      )}

      {/* Curtain halves that break at the horizontal center */}
      {showCurtain && (
        <>
          {/* Top half */}
          <motion.div
            className="absolute left-0 right-0"
            style={{
              top: 0,
              height: "50vh",
              background: topGradient,
              boxShadow:
                theme === "light"
                  ? "0 16px 40px rgba(99,102,241,0.22)"
                  : "0 16px 40px rgba(10,15,29,0.55)",
              borderBottom:
                theme === "light"
                  ? "1px solid rgba(99,102,241,0.18)"
                  : "1px solid rgba(60,80,120,0.18)",
              transformOrigin: "50% 0%",
              zIndex: 110,
              willChange: "transform",
            }}
            variants={curtainTopVariants}
            initial="initial"
            animate={exitAnimation ? "exit" : "hold"}
          >
            <div
              className="absolute left-1/2 top-1/2 -translate-x-1/2 translate-y-[20vh]"
              style={{
                lineHeight: 1.05,
                whiteSpace: "nowrap",
                clipPath: "inset(0 0 50.8% 0)",
              }}
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={`top-${currentGreeting}`}
                  className={`${inter.className} ${
                    theme === "light"
                      ? "text-indigo-900 drop-shadow-md"
                      : "text-white"
                  } text-5xl sm:text-7xl md:text-8xl lg:text-8xl font-semibold uppercase tracking-tight`}
                  initial={{ opacity: 0.001, y: 8, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit="exit"
                  transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
                  variants={textTopExit}
                  style={{ textRendering: "optimizeLegibility" }}
                >
                  {currentText}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>

          {/* Bottom half */}
          <motion.div
            className="absolute left-0 right-0"
            style={{
              bottom: 0,
              height: "50vh",
              background: bottomGradient,
              boxShadow:
                theme === "light"
                  ? "0 -16px 40px rgba(99,102,241,0.22)"
                  : "0 -16px 40px rgba(6,10,20,0.55)",
              borderTop:
                theme === "light"
                  ? "1px solid rgba(99,102,241,0.18)"
                  : "1px solid rgba(60,80,120,0.18)",
              transformOrigin: "50% 100%",
              zIndex: 110,
              willChange: "transform",
            }}
            variants={curtainBottomVariants}
            initial="initial"
            animate={exitAnimation ? "exit" : "hold"}
          >
            <div
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[30vh]"
              style={{
                lineHeight: 1.05,
                whiteSpace: "nowrap",
                clipPath: "inset(49.2% 0 0 0)",
              }}
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={`bottom-${currentGreeting}`}
                  className={`${inter.className} ${
                    theme === "light"
                      ? "text-indigo-900 drop-shadow-md"
                      : "text-white"
                  } text-5xl sm:text-7xl md:text-8xl lg:text-8xl font-semibold uppercase tracking-tight`}
                  initial={{ opacity: 0.001, y: -8, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit="exit"
                  transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
                  variants={textBottomExit}
                  style={{ textRendering: "optimizeLegibility" }}
                >
                  {currentText}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        </>
      )}
    </motion.div>
  );
};

export default IntroAnimation;
