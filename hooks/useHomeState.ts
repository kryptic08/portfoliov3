import { useEffect, useState } from "react";
import { useTheme } from "@/context/ThemeProvider";
import { useLottie } from "@/context/LottieProvider";
import { useNavigation } from "@/context/NavigationProvider";
import { shouldPlayHomeIntro } from "@/lib/intro";

export function useHomeState() {
  const [isClient, setIsClient] = useState(false);
  const [isIntroAnimationFinished, setIsIntroAnimationFinished] = useState(false);
  const [isRadialMenuOpen, setIsRadialMenuOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);

  const { theme } = useTheme();
  const { setNavigationSource, setShouldTriggerTransition } = useNavigation();
  const { setStartLottie, setTheme: setLottieTheme, setIntroComplete } = useLottie();

  useEffect(() => {
    setIsClient(true);
    if (!shouldPlayHomeIntro()) {
      setIsIntroAnimationFinished(true);
      setIntroComplete(true);
    }
  }, [setIntroComplete]);

  useEffect(() => {
    if (!isClient || typeof window === "undefined") return;

    let lenis: any = null;
    let rafId = 0;

    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    const finePointerQuery = window.matchMedia("(pointer: fine)");
    const reducedMotionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );

    const stopLenis = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }

      if (lenis) {
        lenis.destroy();
        lenis = null;
      }
    };

    const startLenis = async () => {
      if (lenis) return;

      const { default: Lenis } = await import("lenis");
      lenis = new Lenis({
        lerp: 0.085,
        smoothWheel: true,
        wheelMultiplier: 0.95,
      });

      const raf = (time: number) => {
        lenis?.raf(time);
        rafId = requestAnimationFrame(raf);
      };

      rafId = requestAnimationFrame(raf);
    };

    const syncLenis = () => {
      const shouldUseLenis =
        desktopQuery.matches &&
        finePointerQuery.matches &&
        !reducedMotionQuery.matches;

      if (shouldUseLenis) {
        startLenis();
      } else {
        stopLenis();
      }
    };

    syncLenis();

    desktopQuery.addEventListener("change", syncLenis);
    finePointerQuery.addEventListener("change", syncLenis);
    reducedMotionQuery.addEventListener("change", syncLenis);

    return () => {
      desktopQuery.removeEventListener("change", syncLenis);
      finePointerQuery.removeEventListener("change", syncLenis);
      reducedMotionQuery.removeEventListener("change", syncLenis);
      stopLenis();
    };
  }, [isClient]);

  useEffect(() => {
    if (typeof window === "undefined" || !isClient) return;

    const handleResize = () => {
      setIsDesktop(window.innerWidth >= 768);
    };

    handleResize();
    window.addEventListener("resize", handleResize);

    return () => window.removeEventListener("resize", handleResize);
  }, [isClient]);

  useEffect(() => {
    setLottieTheme(theme === "dark" ? "dark" : "light");
  }, [theme, setLottieTheme]);

  useEffect(() => {
    if (typeof window === "undefined" || !isClient) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !isDesktop || !isIntroAnimationFinished) return;

      setNavigationSource("modal-toggle");
      setShouldTriggerTransition(false);
      setIsRadialMenuOpen((open) => !open);
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [
    isClient,
    isDesktop,
    isIntroAnimationFinished,
    setNavigationSource,
    setShouldTriggerTransition,
  ]);

  const handleIntroComplete = () => {
    setIsIntroAnimationFinished(true);
    setIntroComplete(true);
  };

  const handleIntroSeventyFive = () => {
    setStartLottie(true);
  };

  const handleMenuToggle = () => {
    setNavigationSource("modal-toggle");
    setShouldTriggerTransition(false);
    setIsRadialMenuOpen((open) => !open);
  };

  return {
    isIntroAnimationFinished,
    isRadialMenuOpen,
    setIsRadialMenuOpen,
    isDesktop,
    handleIntroComplete,
    handleIntroSeventyFive,
    handleMenuToggle,
  };
}
