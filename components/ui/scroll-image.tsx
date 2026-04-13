"use client";

import { useEffect, useRef } from "react";

import { cn } from "@/lib/utils";

interface CardData {
  id: number | string;
  image?: string;
  video?: string;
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

  // IMPORTANT: Clear refs on every render to prevent React 18 Strict Mode bugs with GSAP
  mediaRefs.current = [];

  useEffect(() => {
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

        if (!mediaElements[0] || totalCards === 0) return;

        gsap.set(mediaElements[0], { y: "0%", scale: 1, rotation: 0 });

        for (let i = 1; i < totalCards; i++) {
          if (!mediaElements[i]) continue;
          gsap.set(mediaElements[i], { y: "100%", scale: 1, rotation: 0 });
        }

        const scrollTimeline = gsap.timeline({
          scrollTrigger: {
            trigger: ".sticky-cards",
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
  }, [cards]);

  return (
    <div className={cn("relative w-full", className)} ref={container}>
      <div className="sticky-cards relative flex h-screen w-full items-center justify-center overflow-hidden p-3 lg:p-8">
        <div
          className={cn(
            "relative h-[100%] w-full overflow-hidden rounded-lg ",
            containerClassName,
          )}
        >
          {cards.map((card, i) => {
            const commonClasses = cn(
              "absolute xs:h-full w-full object-cover rounded-2xl", // Added fallback rounded class
              mediaClassName,
            );

            if (card.video) {
              return (
                <video
                  key={card.id}
                  src={card.video} // Put SRC directly on the video tag
                  autoPlay
                  loop
                  muted
                  playsInline
                  className={commonClasses}
                  ref={(el) => {
                    // Force muting at the DOM level (Safari workaround)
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
                className={commonClasses}
                ref={(el) => {
                  if (el) mediaRefs.current[i] = el;
                }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};

export { StickyCard002 };
