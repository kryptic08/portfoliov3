"use client";
import { useEffect, useState } from "react";
import { prioritizeResources } from "@/utils/priority-loading";

/**
 * Client component to handle performance optimizations
 */
export default function PerformanceOptimizer() {
  const [assetsLoaded, setAssetsLoaded] = useState(false);

  useEffect(() => {
    // Only run in browser environment
    if (typeof window === "undefined") return;

    // Set global flag that other components can check
    window.criticalAssetsLoaded = false;

    // Start asset loading immediately
    const startTime = performance.now();
    console.log("Starting critical asset loading");

    // Immediate function to start loading Lanyard
    (async function preloadLanyard() {
      try {
        // Use a more direct path to the module
        const lanyardModule = await import("@/components/Lanyard/Lanyard");
        console.log("Lanyard component preloaded successfully");
        markLanyardLoaded();
      } catch (err) {
        console.warn("Direct Lanyard preload failed, trying alternate:", err);
        // If first method fails, try alternate chunking path
        try {
          // Dynamically build script tag to force immediate loading
          const script = document.createElement("script");
          script.src = "/_next/static/chunks/components_Lanyard_Lanyard.js";
          script.async = false; // Force synchronous loading
          script.onload = () => {
            console.log("Lanyard script loaded via script tag");
            markLanyardLoaded();
          };
          script.onerror = () => {
            console.error("Failed to load Lanyard script");
            markLanyardLoaded(); // Continue anyway
          };
          document.head.appendChild(script);
        } catch (e) {
          console.error("All Lanyard loading methods failed:", e);
          markLanyardLoaded(); // Continue anyway
        }
      }
    })();

    // Immediately start loading background image
    const bgImg = new Image();
    bgImg.src = "/BG.png";
    bgImg.onload = () => markBGLoaded();
    bgImg.onerror = () => markBGLoaded(); // Continue on error

    // Also preload fonts immediately
    if (document.fonts) {
      document.fonts.ready
        .then(() => {
          console.log("Fonts loaded");
          markFontsLoaded();
        })
        .catch(() => {
          console.warn("Font loading error");
          markFontsLoaded(); // Continue anyway
        });
    } else {
      markFontsLoaded(); // Skip if fonts API not available
    }

    // Track loading state
    let lanyardLoaded = false;
    let bgLoaded = false;
    let fontsLoaded = false;

    function markLanyardLoaded() {
      lanyardLoaded = true;
      checkAllLoaded();
    }

    function markBGLoaded() {
      bgLoaded = true;
      checkAllLoaded();
    }

    function markFontsLoaded() {
      fontsLoaded = true;
      checkAllLoaded();
    }

    // Check if all critical assets are loaded
    function checkAllLoaded() {
      if (lanyardLoaded && bgLoaded && fontsLoaded) {
        window.criticalAssetsLoaded = true;
        setAssetsLoaded(true);
        console.log(
          `All critical assets loaded in ${performance.now() - startTime}ms`
        );
        window.dispatchEvent(new CustomEvent("criticalAssetsLoaded"));
        prioritizeResources();
      }
    }

    // Very short timeout - if assets don't load in 1s, continue anyway
    const timeoutId = setTimeout(() => {
      if (!window.criticalAssetsLoaded) {
        console.warn(
          "Timeout reached - proceeding with animation anyway after 1000ms"
        );
        window.criticalAssetsLoaded = true;
        window.dispatchEvent(new CustomEvent("criticalAssetsLoaded"));
        setAssetsLoaded(true);
      }
    }, 1000); // Much shorter timeout

    return () => clearTimeout(timeoutId);
  }, []);

  return null;
}
