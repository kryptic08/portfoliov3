import { useEffect, useRef, useState } from "react";

type WhaleVideoProps = {
  delay?: number; // cooldown in ms
};

export default function WhaleVideo({ delay = 2000 }: WhaleVideoProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isMobile, setIsMobile] = useState(false);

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
    const node = videoRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          node.play().catch(() => {});
        } else {
          node.pause();
        }
      },
      { rootMargin: "200px 0px", threshold: 0 },
    );

    io.observe(node);
    return () => io.disconnect();
  }, []);

  const handleEnded = () => {
    if (isMobile) return;

    setTimeout(() => {
      if (videoRef.current) {
        videoRef.current.currentTime = 0;
        videoRef.current.play().catch(() => {});
      }
    }, delay);
  };

  return (
    <video
      ref={videoRef}
      className="absolute inset-0 w-full h-full object-cover -z-10 pointer-events-none opacity-80"
      loop={isMobile}
      muted
      playsInline
      preload="none"
      onEnded={handleEnded}
    >
      <source src="/Whale.webm" type="video/webm" />
    </video>
  );
}
