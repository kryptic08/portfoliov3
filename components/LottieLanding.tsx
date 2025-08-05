"use client";

import { useEffect, useRef } from "react";
import lottie from "lottie-web";
import { useLottie } from "@/context/LottieProvider"; // Import the context hook

// Dynamic imports to avoid SSR issues
const loadGSAP = async () => {
  if (typeof window === "undefined") return null;

  const gsapModule = await import("gsap");
  const scrollTriggerModule = await import("gsap/dist/ScrollTrigger");
  const scrollToPluginModule = await import("gsap/all");

  gsapModule.default.registerPlugin(
    scrollTriggerModule.ScrollTrigger,
    scrollToPluginModule.ScrollToPlugin
  );

  return {
    gsap: gsapModule.default,
    ScrollTrigger: scrollTriggerModule.ScrollTrigger,
    ScrollToPlugin: scrollToPluginModule.ScrollToPlugin,
  };
};

export default function LottieLanding() {
  const { theme, startLottie, introComplete, scrollableHeight } = useLottie(); // Consume the context
  const animationContainerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const componentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (
      !startLottie ||
      !introComplete ||
      !animationContainerRef.current ||
      scrollableHeight === 0
    )
      return;

    const initializeAnimation = async () => {
      // Wait for GSAP to load
      const gsapModules = await loadGSAP();
      if (!gsapModules) return;

      const { gsap, ScrollTrigger } = gsapModules;

      // Reset scroll position to top at the start
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "instant" });
      }

      const container = animationContainerRef.current;
      const video = videoRef.current;

      if (!container) return;

      // Calculate the target scroll position (just above the About section)
      const aboutSection =
        typeof document !== "undefined"
          ? document.getElementById("about")
          : null;
      const targetScrollPosition = aboutSection
        ? aboutSection.offsetTop - 100
        : typeof window !== "undefined"
        ? window.innerHeight
        : 1000;

      const lottieAnimation = lottie.loadAnimation({
        container,
        renderer: "svg",
        loop: false,
        autoplay: false,
        path: "/lottie-scroll/Landing Page Intro BG.mp4.lottie (1).json",
        rendererSettings: {
          preserveAspectRatio: "xMidYMid slice",
          progressiveLoad: true,
          hideOnTransparent: true,
        },
      });

      let autoPlayComplete = false;
      let rafId: number | null = null;
      let lastAutoScrollProgress = 0;

      // Preload and pre-play video
      if (video) {
        video.preload = "auto";
        video.load();
        video
          .play()
          .then(() => {
            video.pause();
            video.currentTime = 0;
          })
          .catch((e) => console.error("Video preload failed", e));
      }

      lottieAnimation.addEventListener("DOMLoaded", () => {
        if (video && componentRef.current) {
          const totalFrames = lottieAnimation.totalFrames;
          const lottieDuration = 3000;
          const totalDuration = 5000;
          const framesForLottie = 2.9692592592 * 30; // Keep as float for smoother interpolation
          const ease = gsap.parseEase("sine.inOut");

          let scrollStartTime: number | null = null;

          const autoScrollStep = (timestamp: number) => {
            if (!scrollStartTime) scrollStartTime = timestamp;
            const elapsed = timestamp - scrollStartTime;

            if (elapsed <= lottieDuration) {
              const progress = Math.min(elapsed / lottieDuration, 1);
              lastAutoScrollProgress = progress;
              const easedProgress = ease(progress);
              const frame = easedProgress * framesForLottie;
              lottieAnimation.goToAndStop(frame, true);

              // Calculate scroll position based on the target position
              const scrollPosition = targetScrollPosition * easedProgress;
              if (typeof window !== "undefined") {
                window.scrollTo({ top: scrollPosition, behavior: "instant" }); // Use instant for precise control
              }

              // Trigger video slightly earlier
              if (elapsed >= lottieDuration - 100 && !autoPlayComplete) {
                autoPlayComplete = true;
                lottieAnimation.pause();
                if (video) {
                  gsap.set(video, { opacity: 1 });
                  video
                    .play()
                    .catch((e) => console.error("Video play failed", e));
                }
              }
            }

            if (elapsed < totalDuration) {
              rafId = requestAnimationFrame(autoScrollStep);
            } else {
              if (rafId) cancelAnimationFrame(rafId);
              // Ensure scroll position is set to the end of autoplay
              if (typeof window !== "undefined") {
                window.scrollTo({
                  top: targetScrollPosition,
                  behavior: "instant",
                });
              }
            }
          };

          rafId = requestAnimationFrame(autoScrollStep);

          video.addEventListener("ended", () => {
            video.currentTime = 0;
            video.play().catch((e) => console.error("Video loop failed", e));
          });

          // ScrollTrigger to handle user scrolling after autoplay
          gsap.timeline({
            scrollTrigger: {
              trigger: componentRef.current,
              start: `top top-=${targetScrollPosition}`, // Start from the autoplay end position
              end: `+=${scrollableHeight - targetScrollPosition}`, // Continue from autoplay end to full scrollable height
              scrub: 0.05,
              onUpdate: function (scrollTriggerSelf) {
                if (autoPlayComplete) {
                  // Calculate frame based on scroll progress
                  const frame = scrollTriggerSelf.progress * (totalFrames - 1);
                  lottieAnimation.goToAndStop(frame, true);
                }
                if (scrollTriggerSelf.progress < 0.3) {
                  if (!video.paused) video.pause();
                  gsap.set(video, { opacity: 0 });
                } else if (
                  autoPlayComplete &&
                  scrollTriggerSelf.progress >= 0.3 &&
                  video.paused
                ) {
                  video
                    .play()
                    .catch((e) => console.error("Video scrub play failed", e));
                  gsap.set(video, { opacity: 1 });
                }
                if (scrollTriggerSelf.progress >= 0.75) {
                  gsap.to(video, { opacity: 0.3, duration: 0.05 });
                }
              },
            },
          });

          gsap.to([container, ".smoke-overlay"], {
            opacity: 0,
            ease: "sine.out",
            scrollTrigger: {
              trigger: componentRef.current,
              start: "60% top",
              end: "85% top",
              scrub: 0.2,
            },
          });
        }
      });

      return () => {
        if (rafId) cancelAnimationFrame(rafId);
        lottieAnimation.destroy();
        ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
      };
    };

    initializeAnimation();
  }, [startLottie, introComplete, theme, scrollableHeight]);

  return (
    <div
      ref={componentRef}
      className="fixed top-0 left-0 w-full h-screen pointer-events-none z-40"
    >
      <div ref={animationContainerRef} className="animation w-full h-full" />
      <div className="smoke-overlay absolute top-0 left-0 w-full h-full bg-transparent" />
      <video
        ref={videoRef}
        src="/lottie-scroll/Solo 3 seconds.webm"
        muted
        loop
        playsInline
        preload="auto"
        className="solo-video-overlay absolute top-0 left-0 w-full h-full object-cover opacity-0"
      />
    </div>
  );
}
