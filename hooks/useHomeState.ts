import { useEffect, useState } from "react";
import Lenis from "lenis";
import { useTheme } from "@/context/ThemeProvider";
import { useLottie } from "@/context/LottieProvider";
import { useNavigation } from "@/context/NavigationProvider";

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
  }, []);

  useEffect(() => {
    if (!isClient) return;

    const lenis = new Lenis();
    let rafId = 0;

    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };

    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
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
