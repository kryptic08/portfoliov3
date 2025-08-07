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

  // Wait for critical assets with a much shorter timeout
  useEffect(() => {
    if (typeof window === "undefined" || !shouldDisplayIntro) return;

    if ((window as any).criticalAssetsLoaded) {
      setShowLoadingScreen(false);
      setCriticalAssetsReady(true);
      return;
    }

    const handleAssetsLoaded = () => {
      setShowLoadingScreen(false);
      setCriticalAssetsReady(true);
    };

    window.addEventListener("criticalAssetsLoaded", handleAssetsLoaded);

    const timeout = setTimeout(() => {
      setShowLoadingScreen(false);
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
    setIsReady(true);
    requestAnimationFrame(() => {
      if (currentGreeting === 0) {
        document.body.classList.add("intro-started");
      }
    });
  }, [criticalAssetsReady, currentGreeting, shouldDisplayIntro]);

  // Start curtain immediately when ready; run greetings quickly while curtain is visible.
  useEffect(() => {
    if (!isReady || !criticalAssetsReady || !shouldDisplayIntro) return;

    // Ensure curtain is visible as soon as we begin greetings
    if (!showCurtain) {
      setShowCurtain(true);
    }

    if (currentGreeting < greetings.length) {
      const timer = setTimeout(() => {
        setCurrentGreeting((g) => g + 1);
      }, 220); // faster cycle so text appears clearly before exit
      return () => clearTimeout(timer);
    }
  }, [
    currentGreeting,
    showCurtain,
    isReady,
    criticalAssetsReady,
    shouldDisplayIntro,
  ]);

  // Trigger exit sequence after brief greeting display while curtain is visible
  useEffect(() => {
    if (showCurtain && !exitAnimation && shouldDisplayIntro) {
      const timer = setTimeout(() => {
        onSeventyFivePercent();
        setExitAnimation(true);
      }, 650); // allow a short readable moment for greetings before splitting
      return () => clearTimeout(timer);
    }
  }, [showCurtain, exitAnimation, shouldDisplayIntro, onSeventyFivePercent]);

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
  // Ensure the curtain intro still renders on top to avoid late reveal
  if (shouldDisplayIntro && showLoadingScreen) {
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

  if (!criticalAssetsReady && !isReady) {
    // Render an invisible overlay so the curtain can still mount immediately once ready
    return (
      <div
        className={`fixed inset-0 ${bgBase} z-[100]`}
        style={{ background: "transparent" }}
      ></div>
    );
  }

  const currentText =
    currentGreeting < greetings.length
      ? greetings[currentGreeting]
      : greetings[greetings.length - 1];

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
      {/* Text is rendered inside each curtain half so it appears, then exits with the halves */}
      {/* Standalone top-level text container removed */}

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
            {/* Top text inside top curtain; bias downward using translate for precise visual centering */}
            <div
              className="absolute left-1/2 top-1/2 -translate-x-1/2 translate-y-[20vh]"
              style={{
                lineHeight: 1.05,
                whiteSpace: "nowrap",
                clipPath: "inset(0 0 50.8% 0)",
              }}
            >
              <AnimatePresence mode="wait">
                {currentGreeting < greetings.length && (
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
                )}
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
            {/* Bottom text inside bottom curtain; bias upward using translate for precise visual centering */}
            <div
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[30vh]"
              style={{
                lineHeight: 1.05,
                whiteSpace: "nowrap",
                clipPath: "inset(49.2% 0 0 0)",
              }}
            >
              <AnimatePresence mode="wait">
                {currentGreeting < greetings.length && (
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
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </>
      )}
    </motion.div>
  );
};

export default IntroAnimation;
