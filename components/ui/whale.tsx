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

  const handleEnded = () => {
    if (isMobile) return;

    setTimeout(() => {
      if (videoRef.current) {
        videoRef.current.currentTime = 0;
        videoRef.current.play();
      }
    }, delay);
  };

  return (
    <video
      ref={videoRef}
      className="absolute inset-0 w-full h-full object-cover -z-10 pointer-events-none opacity-80"
      autoPlay
      loop={isMobile}
      muted
      playsInline
      preload={isMobile ? "none" : "metadata"}
      onEnded={handleEnded}
    >
      <source src="/Whale.webm" type="video/webm" />
    </video>
  );
}
