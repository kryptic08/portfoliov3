import React, { useEffect, useRef, useState } from "react";

interface VideoPlayerProps {
  src: string;
  className?: string;
  autoPlay?: boolean;
  muted?: boolean;
  loop?: boolean;
  controls?: boolean;
  width?: string | number;
  height?: string | number;
  poster?: string;
}

export default function VideoPlayer({
  src,
  className = "",
  autoPlay = true,
  muted = true,
  loop = true,
  controls = false,
  width = "100%",
  height = "auto",
  poster,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const videoElement = videoRef.current;
    if (!videoElement) return;

    const handleCanPlay = () => {
      setIsLoaded(true);
    };

    videoElement.addEventListener("canplay", handleCanPlay);

    // Attempt to load the video
    if (videoElement.readyState >= 3) {
      setIsLoaded(true);
    }

    return () => {
      videoElement.removeEventListener("canplay", handleCanPlay);
    };
  }, []);

  return (
    <div
      className={`video-container ${
        isLoaded ? "loaded" : "loading"
      } ${className}`}
    >
      {!isLoaded && poster && (
        <div className="poster-container" style={{ width, height }}>
          <img
            src={poster}
            alt="Video poster"
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        </div>
      )}
      <video
        ref={videoRef}
        src={src}
        autoPlay={autoPlay}
        muted={muted}
        loop={loop}
        controls={controls}
        width={width}
        height={height}
        playsInline
        style={{ display: isLoaded ? "block" : "none" }}
        onError={(e) => console.error("Video error:", e)}
      />
    </div>
  );
}
