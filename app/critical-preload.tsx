import React from "react";

export function CriticalPreload() {
  return (
    <>
      <script
        dangerouslySetInnerHTML={{
          __html: `
            // Early detection of critical assets
            (function() {
              window.criticalAssetsLoaded = false;
              window.loadingStartTime = Date.now();
              
              // Track our critical assets
              const criticalAssets = [
                '/BG.png', 
                '/fonts/jetbrains-mono.woff2',
                '/_next/static/chunks/components_Hello.js',
                '/_next/static/chunks/components_Lanyard_Lanyard.js'
              ];
              
              // Preload Lanyard immediately
              const lanyardPreload = document.createElement('link');
              lanyardPreload.rel = 'preload';
              lanyardPreload.as = 'script';
              lanyardPreload.href = '/_next/static/chunks/components_Lanyard_Lanyard.js';
              lanyardPreload.fetchPriority = 'high';
              document.head.appendChild(lanyardPreload);

              // Connection speed detection
              const connectionType = navigator.connection ? 
                navigator.connection.effectiveType : '4g';
              const isSlowConnection = connectionType === '2g' || connectionType === 'slow-2g';
              
              // Start loading components asap
              setTimeout(() => {
                try {
                  // Start importing the Lanyard component immediately
                  import('../components/Lanyard/Lanyard');
                  import('../components/Hello');
                } catch (e) {
                  console.warn('Early component import failed:', e);
                }
              }, 0);
              
              // Mark as ready after DOM is interactive or timeout
              const markReady = () => {
                // Ensure minimum loading time for visual consistency
                const timeElapsed = Date.now() - window.loadingStartTime;
                const minimumLoadTime = isSlowConnection ? 1500 : 1000;
                
                if (timeElapsed < minimumLoadTime) {
                  setTimeout(() => {
                    window.criticalAssetsLoaded = true;
                    window.dispatchEvent(new Event('criticalAssetsLoaded'));
                    document.body.classList.add('critical-assets-ready');
                    console.log('Critical assets marked as loaded after minimum time');
                  }, minimumLoadTime - timeElapsed);
                } else {
                  window.criticalAssetsLoaded = true;
                  window.dispatchEvent(new Event('criticalAssetsLoaded'));
                  document.body.classList.add('critical-assets-ready');
                  console.log('Critical assets marked as loaded');
                }
              };
              
              // Mark as ready when DOM is interactive or after timeout
              if (document.readyState === 'interactive' || document.readyState === 'complete') {
                markReady();
              } else {
                document.addEventListener('DOMContentLoaded', markReady);
                // Failsafe - mark as ready after 2.5s max no matter what
                setTimeout(markReady, 2500);
              }

              // Network detection
              if (navigator.connection) {
                navigator.connection.addEventListener('change', function() {
                  console.log('Network connection changed to:', navigator.connection.effectiveType);
                });
              }
            })();
          `,
        }}
      />
    </>
  );
}
