"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

import { cn } from "@/lib/utils";

interface CardData {
  id: number | string;
  image?: string;
  video?: string;
  poster?: string;
  alt?: string;
}

interface StickyCard002Props {
  cards: CardData[];
  className?: string;
  containerClassName?: string;
  mediaClassName?: string;
}

const StickyCard002 = ({
  cards,
  className,
  containerClassName,
  mediaClassName,
}: StickyCard002Props) => {
  const container = useRef<HTMLDivElement>(null);
  const mediaRefs = useRef<(HTMLImageElement | HTMLVideoElement | null)[]>([]);
  const [isMobile, setIsMobile] = useState(false);

  // IMPORTANT: Clear refs on every render to prevent React 18 Strict Mode bugs with GSAP
  mediaRefs.current = [];

  useEffect(() => {
    if (typeof window === "undefined") return;

    const mobileQuery = window.matchMedia(
      "(max-width: 1023px), (pointer: coarse)",
    );
    const sync = () => setIsMobile(mobileQuery.matches);

    sync();
    mobileQuery.addEventListener("change", sync);

    return () => mobileQuery.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (isMobile) return;

    let cancelled = false;
    let resizeObserver: ResizeObserver | undefined;
    let cleanupContext: { revert: () => void } | undefined;

    const init = async () => {
      if (typeof window === "undefined") return;

      const { default: gsap } = await import("gsap");
      const { ScrollTrigger } = await import("gsap/ScrollTrigger");

      if (cancelled) return;

      gsap.registerPlugin(ScrollTrigger);

      cleanupContext = gsap.context(() => {
        const mediaElements = mediaRefs.current;
        const totalCards = mediaElements.length;
        const stickyRoot = container.current?.querySelector(".sticky-cards");

        if (!mediaElements[0] || totalCards === 0 || !stickyRoot) return;

        gsap.set(mediaElements[0], { y: "0%", scale: 1, rotation: 0 });

        for (let i = 1; i < totalCards; i++) {
          if (!mediaElements[i]) continue;
          gsap.set(mediaElements[i], { y: "100%", scale: 1, rotation: 0 });
        }

        const scrollTimeline = gsap.timeline({
          scrollTrigger: {
            trigger: stickyRoot,
            start: "top top",
            end: `+=${window.innerHeight * (totalCards - 1)}`,
            pin: true,
            scrub: 0.5,
            pinSpacing: true,
          },
        });

        for (let i = 0; i < totalCards - 1; i++) {
          const currentMedia = mediaElements[i];
          const nextMedia = mediaElements[i + 1];
          const position = i;

          if (!currentMedia || !nextMedia) continue;

          scrollTimeline.to(
            currentMedia,
            {
              scale: 0.7,
              rotation: 5,
              duration: 1,
              ease: "none",
            },
            position,
          );

          scrollTimeline.to(
            nextMedia,
            {
              y: "0%",
              duration: 1,
              ease: "none",
            },
            position,
          );
        }
      }, container);

      resizeObserver = new ResizeObserver(() => {
        ScrollTrigger.refresh();
      });

      if (container.current) {
        resizeObserver.observe(container.current);
      }
    };

    void init();

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      cleanupContext?.revert();
    };
  }, [cards, isMobile]);

  useEffect(() => {
    if (!isMobile || typeof window === "undefined") return;

    const videos = mediaRefs.current.filter(
      (el): el is HTMLVideoElement => el instanceof HTMLVideoElement,
    );

    if (videos.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const video = entry.target as HTMLVideoElement;

          if (entry.isIntersecting) {
            void video.play().catch(() => {
              // Autoplay can still be blocked by certain browsers.
            });
          } else {
            video.pause();
          }
        });
      },
      { threshold: 0.6 },
    );

    videos.forEach((video) => observer.observe(video));

    return () => observer.disconnect();
  }, [cards, isMobile]);

  const renderMedia = (card: CardData, i: number) => {
    const commonClasses = cn(
      "absolute xs:h-full w-full object-cover rounded-2xl",
      mediaClassName,
    );

    if (card.video) {
      return (
        <video
          key={card.id}
          src={card.video}
          poster={card.poster}
          autoPlay
          loop
          muted
          playsInline
          preload={isMobile ? "metadata" : "metadata"}
          className={commonClasses}
          ref={(el) => {
            if (el) {
              el.defaultMuted = true;
              el.muted = true;
              mediaRefs.current[i] = el;
            }
          }}
        />
      );
    }

    return (
      <img
        key={card.id}
        src={card.image}
        alt={card.alt || `Card ${i}`}
        loading={i === 0 ? "eager" : "lazy"}
        decoding="async"
        className={commonClasses}
        ref={(el) => {
          if (el) mediaRefs.current[i] = el;
        }}
      />
    );
  };

  if (isMobile) {
    return (
      <div className={cn("relative w-full py-6", className)} ref={container}>
        <div className="flex w-full overflow-x-auto snap-x snap-mandatory gap-4 px-6 pb-6 mt-4 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          {cards.map((card, i) => (
            <motion.div
              key={card.id}
              initial={{ scale: 0.85, opacity: 0.4 }}
              whileInView={{ scale: 1, opacity: 1 }}
              viewport={{ amount: 0.5 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className={cn(
                "snap-center shrink-0 w-[85vw] sm:w-[60vw] h-[65svh] min-h-[420px] relative overflow-hidden rounded-3xl bg-black shadow-[0_8px_30px_rgba(0,0,0,0.3)]",
                containerClassName,
              )}
            >
              {renderMedia(card, i)}
              <div className="pointer-events-none absolute inset-0 rounded-3xl ring-1 ring-white/20" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/50 to-transparent" />
            </motion.div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("relative w-full", className)} ref={container}>
      <div className="sticky-cards relative flex h-screen w-full items-center justify-center overflow-hidden p-3 lg:p-8">
        <div
          className={cn(
            "relative h-[100%] w-full overflow-hidden rounded-lg ",
            containerClassName,
          )}
        >
          {cards.map((card, i) => renderMedia(card, i))}
        </div>
      </div>
    </div>
  );
};

export { StickyCard002 };
