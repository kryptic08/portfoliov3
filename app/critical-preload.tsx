import React from "react";

export function CriticalPreload() {
  return (
    <>
      <script
        dangerouslySetInnerHTML={{
          __html: `
            (function() {
              window.criticalAssetsLoaded = false;
              window.loadingStartTime = Date.now();
              var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
              var isSlowConnection = Boolean(conn && (conn.saveData || conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g' || conn.effectiveType === '3g'));

              var markReady = function() {
                if (window.criticalAssetsLoaded) return;
                var timeElapsed = Date.now() - window.loadingStartTime;
                var minimumLoadTime = isSlowConnection ? 1500 : 1000;

                if (timeElapsed < minimumLoadTime) {
                  setTimeout(function() {
                    window.criticalAssetsLoaded = true;
                    window.dispatchEvent(new Event('criticalAssetsLoaded'));
                    if (document.body) document.body.classList.add('critical-assets-ready');
                  }, minimumLoadTime - timeElapsed);
                } else {
                  window.criticalAssetsLoaded = true;
                  window.dispatchEvent(new Event('criticalAssetsLoaded'));
                  if (document.body) document.body.classList.add('critical-assets-ready');
                }
              };

              if (document.readyState === 'interactive' || document.readyState === 'complete') {
                markReady();
              } else {
                document.addEventListener('DOMContentLoaded', markReady, { once: true });
                setTimeout(markReady, 2500);
              }
            })();
          `,
        }}
      />
    </>
  );
}
