import { useEffect, useState } from "react";
import { preloadComponent } from "../../utils/componentLoader";

interface PerformanceOptimizerProps {
  onAssetsLoaded?: () => void;
}

export default function PerformanceOptimizer({
  onAssetsLoaded,
}: PerformanceOptimizerProps) {
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const [componentsLoaded, setComponentsLoaded] = useState(false);

  useEffect(() => {
    console.log("Starting critical asset loading");

    // Preload fonts properly
    document.fonts.ready.then(() => {
      console.log("Fonts loaded");
      setFontsLoaded(true);
    });

    // Preload critical components
    const preloadCriticalComponents = async () => {
      const lanyardLoaded = await preloadComponent("Lanyard");
      const helloLoaded = await preloadComponent("Hello");

      if (lanyardLoaded && helloLoaded) {
        setComponentsLoaded(true);
      }
    };

    preloadCriticalComponents();
  }, []);

  // When all assets are loaded, notify parent component
  useEffect(() => {
    if (fontsLoaded && componentsLoaded) {
      // Use requestAnimationFrame to ensure this runs after hydration
      requestAnimationFrame(() => {
        // Add critical-assets-ready class client-side only
        document.body.classList.add("critical-assets-ready");

        // Calculate and log the load time
        let loadTime;
        if (performance.timing) {
          loadTime = performance.now() - performance.timing.navigationStart;
        } else {
          loadTime = performance.now();
        }
        console.log(`All critical assets loaded in ${loadTime}ms`);

        // Notify the parent component if callback exists
        if (onAssetsLoaded) {
          onAssetsLoaded();
        }
      });
    }
  }, [fontsLoaded, componentsLoaded, onAssetsLoaded]);

  return null; // This is a utility component with no UI
}
