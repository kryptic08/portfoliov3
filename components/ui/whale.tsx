import { useRef } from "react";

type WhaleVideoProps = {
  delay?: number; // cooldown in ms
};

export default function WhaleVideo({ delay = 2000 }: WhaleVideoProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const handleEnded = () => {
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
      className="absolute inset-0 w-full h-full object-cover z-30"
      autoPlay
      muted
      playsInline
      preload="metadata"
      onEnded={handleEnded}
    >
      <source src="/Whale.webm" type="video/webm" />
    </video>
  );
}