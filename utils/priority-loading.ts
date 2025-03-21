/**
 * Utility functions for prioritized content loading
 */

// Add TypeScript declarations for the global window object
declare global {
  interface Window {
    criticalAssetsLoaded: boolean;
  }
}

// Track which components have been loaded
const loadedComponents = new Set<string>();

/**
 * Determines if content should be loaded based on priority and viewport visibility
 * @param id Unique identifier for the component
 * @param priority Loading priority (1-5, 1 being highest)
 * @param rootMargin Distance from viewport to pre-load
 * @returns Promise that resolves when the component should be loaded
 */
export function shouldLoadContent(
  id: string, 
  priority: number = 3, 
  rootMargin: string = '200px'
): Promise<boolean> {
  // Check for browser environment
  if (typeof window === 'undefined') {
    return Promise.resolve(true); // SSR case - always load
  }
  
  // If already loaded, return immediately
  if (loadedComponents.has(id)) {
    return Promise.resolve(true);
  }
  
  // For highest priority (1), load immediately
  if (priority === 1) {
    loadedComponents.add(id);
    return Promise.resolve(true);
  }
  
  return new Promise(resolve => {
    // If document not ready yet, wait for it
    if (document.readyState !== 'complete') {
      window.addEventListener('load', () => checkAndLoad(), { once: true });
    } else {
      checkAndLoad();
    }
    
    function checkAndLoad() {
      // For priority 2, load after document is ready
      if (priority === 2) {
        loadedComponents.add(id);
        resolve(true);
        return;
      }
      
      // For other priorities, use Intersection Observer
      const observer = new IntersectionObserver(
        entries => {
          if (entries[0].isIntersecting) {
            loadedComponents.add(id);
            observer.disconnect();
            resolve(true);
          }
        },
        { rootMargin }
      );
      
      // Find element or wait for it
      const findElement = () => {
        const element = document.getElementById(id);
        if (element) {
          observer.observe(element);
        } else {
          // If element doesn't exist yet, retry in a short while
          setTimeout(findElement, 100);
        }
      };
      
      findElement();
      
      // Fallback - if takes too long based on priority, load anyway
      setTimeout(() => {
        if (!loadedComponents.has(id)) {
          loadedComponents.add(id);
          observer.disconnect();
          resolve(true);
        }
      }, priority * 1000); // Higher priority = shorter timeout
    }
  });
}

/**
 * Helper to prioritize resources loading
 */
export function prioritizeResources() {
  // Check for browser environment
  if (typeof window === 'undefined') {
    return () => {}; // No-op for SSR
  }
  
  // Find all images and set loading attribute based on visibility
  const allImages = document.querySelectorAll('img');
  
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        const img = entry.target as HTMLImageElement;
        if (entry.isIntersecting) {
          // If image becomes visible, load it eagerly
          img.loading = 'eager';
          // And actually set the src if it was deferred
          if (img.dataset.src) {
            img.src = img.dataset.src;
            delete img.dataset.src;
          }
        } else if (!img.complete && img.src) {
          // If image is not visible and not loaded, defer it
          img.loading = 'lazy';
        }
      });
    },
    { rootMargin: '200px' }
  );
  
  allImages.forEach(img => observer.observe(img));
  
  return () => observer.disconnect();
}
