"use client";
import { useEffect } from "react";
import { prioritizeResources } from "@/utils/priority-loading";

/**
 * Client component to handle performance optimizations
 */
export default function PerformanceOptimizer() {
  useEffect(() => {
    // Only run in browser environment
    if (typeof window === "undefined") return;

    // Set global flag that other components can check
    window.criticalAssetsLoaded = false;

    // Skip Lanyard preloading completely to avoid SSG issues
    // Lanyard will be loaded dynamically when needed

    // Immediately start loading background image
    const bgImg = new Image();
    bgImg.src = "/BG.png";
    bgImg.onload = () => markBGLoaded();
    bgImg.onerror = () => markBGLoaded(); // Continue on error

    // Also preload fonts immediately
    if (document.fonts) {
      document.fonts.ready
        .then(() => markFontsLoaded())
        .catch(() => {
          markFontsLoaded(); // Continue anyway
        });
    } else {
      markFontsLoaded(); // Skip if fonts API not available
    }

    // Track loading state - no Lanyard loading
    let bgLoaded = false;
    let fontsLoaded = false;

    function markBGLoaded() {
      bgLoaded = true;
      checkAllLoaded();
    }

    function markFontsLoaded() {
      fontsLoaded = true;
      checkAllLoaded();
    }

    // Check if all critical assets are loaded (excluding Lanyard)
    function checkAllLoaded() {
      if (bgLoaded && fontsLoaded) {
        window.criticalAssetsLoaded = true;
        window.dispatchEvent(new CustomEvent("criticalAssetsLoaded"));
        prioritizeResources();
      }
    }

    // Very short timeout - if assets don't load in 1s, continue anyway
    const timeoutId = setTimeout(() => {
      if (!window.criticalAssetsLoaded) {
        window.criticalAssetsLoaded = true;
        window.dispatchEvent(new CustomEvent("criticalAssetsLoaded"));
      }
    }, 1000); // Much shorter timeout

    return () => clearTimeout(timeoutId);
  }, []);

  return null;
}
