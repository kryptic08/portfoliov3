import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';

// Register the GSAP plugin
gsap.registerPlugin(ScrollTrigger);

// Define TypeScript interfaces for your props
interface ScrollVideoParallaxProps {
  videoSrc: string;
  heading: string;
  subheading: React.ReactNode; // Allows strings or JSX elements (like <span>)
}

const ScrollVideoParallax: React.FC<ScrollVideoParallaxProps> = ({ 
  videoSrc, 
  heading, 
  subheading 
}) => {
  // Strongly type our refs
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  
  // State types
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // 1. FETCH VIDEO AS BLOB (The ultimate anti-lag trick)
  useEffect(() => {
    const loadVideoIntoMemory = async () => {
      try {
        const response = await fetch(videoSrc);
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        setVideoUrl(url);
        setLoading(false);
      } catch (error) {
        console.warn("Could not fetch video into memory, falling back to network stream.", error);
        setVideoUrl(videoSrc); // Fallback for CORS issues
        setLoading(false);
      }
    };
    
    loadVideoIntoMemory();

    return () => {
      // Cleanup memory to prevent memory leaks when component unmounts
      if (videoUrl && videoUrl.startsWith('blob:')) {
        URL.revokeObjectURL(videoUrl);
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoSrc]);

  // 2. SETUP SCROLL ANIMATION
  useEffect(() => {
    if (loading || !videoUrl) return;

    let ctx = gsap.context(() => {
      const video = videoRef.current;
      const text = textRef.current;

      // Null check for TypeScript
      if (!video || !text || !containerRef.current) return;

      const setupTrigger = () => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: containerRef.current,
            start: "top top",
            end: "+=300%",
            scrub: 0.5, // 0.5s smoothing
            pin: true,
          }
        });

        let targetTime = 0;
        let renderId: number;

        // Proxy object to track scroll progress safely
        const scrollProxy = { progress: 0 };

        // 3. HARDWARE-ACCELERATED RENDER LOOP
        const render = () => {
          if (video && video.duration) {
            // Only update if difference is noticeable to prevent decoder thrashing
            if (Math.abs(video.currentTime - targetTime) > 0.01) {
              video.currentTime = targetTime;
            }
          }
          renderId = requestAnimationFrame(render);
        };
        render(); // Start the loop

        // GSAP updates the target time smoothly
        tl.to(scrollProxy, {
          progress: 1,
          ease: "none",
          onUpdate: () => {
            if (video && video.duration) {
              // Calculate target time (leaving a 0.05s buffer to prevent ending bugs)
              targetTime = scrollProxy.progress * (video.duration - 0.05);
            }
          }
        }, 0);

        // Parallax Text Animation
        tl.fromTo(text, 
          { y: 150, opacity: 0 },
          { y: -150, opacity: 1, ease: "power1.inOut" },
          0 
        );

        return () => cancelAnimationFrame(renderId); // Cleanup the requestAnimationFrame
      };

      if (video.readyState >= 1) {
        setupTrigger();
      } else {
        video.addEventListener('loadedmetadata', setupTrigger);
        return () => video.removeEventListener('loadedmetadata', setupTrigger);
      }

    }, containerRef);

    return () => ctx.revert(); // Cleanup GSAP context on unmount
  }, [loading, videoUrl]);

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height: '100vh',
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: '#000'
      }}
    >
      {/* Loading State Overlay */}
      {loading && (
        <div style={{
          position: 'absolute', inset: 0, display: 'flex', 
          alignItems: 'center', justifyContent: 'center', color: 'white', zIndex: 10
        }}>
          <h2>Loading high-res video...</h2>
        </div>
      )}

      {/* Background Video */}
      {videoUrl && (
        <video
          ref={videoRef}
          src={videoUrl}
          muted
          playsInline // CRITICAL for mobile smooth playback
          preload="auto"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            position: 'absolute',
            top: 0,
            left: 0,
            zIndex: 1,
            opacity: loading ? 0 : 0.6,
            transition: 'opacity 0.5s ease',
            pointerEvents: 'none' // Ensures touch-scrolling works on mobile over the video
          }}
        />
      )}

      {/* Sticky Parallax Text */}
      <div
        ref={textRef}
        style={{
          position: 'relative',
          zIndex: 2,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          color: 'white',
          textAlign: 'center',
          padding: '0 20px',
          pointerEvents: 'none' // Prevents text from blocking the scroll
        }}
      >
        <h1 style={{ fontSize: '4rem', fontWeight: 'bold', margin: 0, textShadow: '2px 2px 10px rgba(0,0,0,0.5)' }}>
          {heading}
        </h1>
        <p style={{ fontSize: '1.5rem', marginTop: '1rem', maxWidth: '600px', textShadow: '1px 1px 5px rgba(0,0,0,0.5)' }}>
          {subheading}
        </p>
      </div>
    </div>
  );
};

export default ScrollVideoParallax;