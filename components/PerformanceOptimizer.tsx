"use client";
import { useEffect } from "react";

/**
 * Client component to handle performance optimizations
 */
export default function PerformanceOptimizer() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    const markFontsLoaded = () => {
      if (!window.criticalAssetsLoaded) {
        window.criticalAssetsLoaded = true;
        window.dispatchEvent(new CustomEvent("criticalAssetsLoaded"));
      }
    };

    if (document.fonts) {
      document.fonts.ready.then(markFontsLoaded).catch(markFontsLoaded);
    } else {
      markFontsLoaded();
    }

    const timeoutId = setTimeout(markFontsLoaded, 1000);
    return () => clearTimeout(timeoutId);
  }, []);

  return null;
}
