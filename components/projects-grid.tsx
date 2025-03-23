import { cn } from "@/lib/utils";
import React, { memo, useEffect } from "react";
import Image from "next/image";
import {
  Github,
  ExternalLink,
  Code,
  LayoutDashboard,
  Database,
  Smartphone,
  Play,
  Pause,
  Wifi,
  WifiOff,
  Video,
  Maximize,
  Minimize,
} from "lucide-react";
import { KirbyLoader } from "@/components/ui/kirby-loader";

// Update the Project interface to include video control properties
export interface Project {
  title: string;
  description: string;
  image?: string;
  video?: string;
  technologies?: string[];
  github?: string;
  liveDemo?: string;
  featured?: boolean;
  videoAutoplay?: boolean;
  showPlayButton?: boolean;
}

// Network connection status hook
function useNetworkStatus() {
  const [isSlowConnection, setIsSlowConnection] = React.useState(false);

  React.useEffect(() => {
    // Check if we're in a browser environment
    if (typeof navigator !== "undefined") {
      // Use the Network Information API if available
      const connection =
        (navigator as any).connection ||
        (navigator as any).mozConnection ||
        (navigator as any).webkitConnection;

      if (connection) {
        // Initial check
        const checkConnectionSpeed = () => {
          // Consider slow if downlink is less than 1.5 Mbps or effectiveType is not 4g
          const isSlow =
            connection.downlink < 1.5 ||
            (connection.effectiveType && connection.effectiveType !== "4g");
          setIsSlowConnection(isSlow);
        };

        checkConnectionSpeed();

        // Listen for connection changes
        connection.addEventListener("change", checkConnectionSpeed);
        return () =>
          connection.removeEventListener("change", checkConnectionSpeed);
      } else {
        // Fallback: check if the user agent indicates a mobile device
        const userAgent = navigator.userAgent;
        const isMobile =
          /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
            userAgent
          );
        setIsSlowConnection(isMobile); // Assume mobile connections might be slower
      }
    }
  }, []);

  return isSlowConnection;
}

// Update the component to accept projects as a prop
interface ProjectsGridProps {
  projects: Project[];
}

export default function ProjectsGrid({ projects }: ProjectsGridProps) {
  // Ensure we have exactly 8 items to display and handle empty projects array
  const projectsWithDefaults = projects || [];
  const displayProjects = [...projectsWithDefaults];

  // If we have fewer than 8 projects, fill with placeholders to avoid errors
  while (displayProjects.length < 8) {
    displayProjects.push({
      title: "Coming Soon",
      description: "A new project is in development",
      technologies: ["Development"],
    });
  }

  // Take first 8 projects
  const firstEightProjects = displayProjects.slice(0, 8);

  return (
    <div className="max-w-6xl mx-auto mb-16 px-4 sm:px-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        {/* First row: Rectangle + Square */}
        <div className="md:col-span-2 aspect-[16/9] md:aspect-[2/1] rounded-xl overflow-hidden">
          <ProjectCard project={firstEightProjects[0]} isRectangle={true} />
        </div>
        <div className="aspect-square rounded-xl overflow-hidden">
          <ProjectCard project={firstEightProjects[1]} />
        </div>

        {/* Second row: Square + Rectangle */}
        <div className="aspect-square rounded-xl overflow-hidden">
          <ProjectCard project={firstEightProjects[2]} />
        </div>
        <div className="md:col-span-2 aspect-[16/9] md:aspect-[2/1] rounded-xl overflow-hidden">
          <ProjectCard project={firstEightProjects[3]} isRectangle={true} />
        </div>

        {/* Third row: 3 Squares */}
        <div className="aspect-square rounded-xl overflow-hidden">
          <ProjectCard project={firstEightProjects[4]} />
        </div>
        <div className="aspect-square rounded-xl overflow-hidden">
          <ProjectCard project={firstEightProjects[5]} />
        </div>
        <div className="aspect-square rounded-xl overflow-hidden">
          <ProjectCard project={firstEightProjects[6]} />
        </div>

        {/* Fourth row: Rectangle spanning full width */}
        <div className="md:col-span-3 aspect-[16/9] md:aspect-[3/1] rounded-xl overflow-hidden">
          <ProjectCard
            project={firstEightProjects[7]}
            isRectangle={true}
            isWide={true}
          />
        </div>
      </div>
    </div>
  );
}

// Generate a placeholder color based on the video filename for consistent colors
function generateColorFromString(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }

  // Generate a vibrant, but not too light color
  const h = hash % 360;
  const s = 65 + (hash % 20); // 65-85% saturation
  const l = 40 + (hash % 10); // 40-50% lightness for darker colors that work well with text

  return `hsl(${h}, ${s}%, ${l}%)`;
}

// Component for each project card
const ProjectCard = React.memo(
  ({
    project,
    isRectangle = false,
    isWide = false,
  }: {
    project: Project;
    index?: number;
    isRectangle?: boolean;
    isWide?: boolean;
  }) => {
    const videoRef = React.useRef<HTMLVideoElement>(null);
    const cardRef = React.useRef<HTMLDivElement>(null);
    const containerRef = React.useRef<HTMLDivElement>(null);
    const [isVisible, setIsVisible] = React.useState(false);
    const [isLoading, setIsLoading] = React.useState(true);
    const [imageError, setImageError] = React.useState(false);
    const [videoLoaded, setVideoLoaded] = React.useState(false);
    const [isPlaying, setIsPlaying] = React.useState(false);
    const [isBuffering, setIsBuffering] = React.useState(false);
    const [userClickedPlay, setUserClickedPlay] = React.useState(false);
    const [videoError, setVideoError] = React.useState(false);
    const [retryCount, setRetryCount] = React.useState(0);
    const [loadingProgress, setLoadingProgress] = React.useState(0);
    const [isFullscreen, setIsFullscreen] = React.useState(false);
    const MAX_RETRIES = 3;

    // Generate a consistent background color based on the video URL
    const placeholderBgColor = React.useMemo(() => {
      if (project.video) {
        return generateColorFromString(project.video);
      }
      return "#1f2937"; // Default gray background
    }, [project.video]);

    // Check if we're on a slow connection
    const isSlowConnection = useNetworkStatus();

    // Set up video preloading when card is in viewport
    React.useEffect(() => {
      const currentCard = cardRef.current;
      // Create observer with even larger rootMargin to preload much earlier
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              setIsVisible(true);
              // Once we've seen it, no need to keep observing
              if (currentCard) observer.unobserve(currentCard);
            }
          });
        },
        {
          rootMargin: "400px", // Increased from 300px for earlier loading
          threshold: 0.01, // Lowered threshold to detect earlier
        }
      );

      if (currentCard) {
        observer.observe(currentCard);
      }

      return () => {
        if (currentCard) {
          observer.unobserve(currentCard);
        }
        observer.disconnect();
      };
    }, []);

    // Setup DNS prefetch for video domain - FIX for removeChild error
    React.useEffect(() => {
      if (project.video && typeof document !== "undefined") {
        // Use unique IDs for the elements so we can find them later
        const prefetchId = `dns-prefetch-video-${Math.random()
          .toString(36)
          .substring(2, 9)}`;
        const preconnectId = `preconnect-video-${Math.random()
          .toString(36)
          .substring(2, 9)}`;

        // Add DNS prefetch link with ID
        const linkEl = document.createElement("link");
        linkEl.rel = "dns-prefetch";
        linkEl.href = "https://video.kirbycope.com";
        linkEl.id = prefetchId;
        document.head.appendChild(linkEl);

        // Add preconnect with ID
        const preconnectEl = document.createElement("link");
        preconnectEl.rel = "preconnect";
        preconnectEl.href = "https://video.kirbycope.com";
        preconnectEl.id = preconnectId;
        document.head.appendChild(preconnectEl);

        return () => {
          // Safely remove elements by ID if they exist
          const prefetchElement = document.getElementById(prefetchId);
          if (prefetchElement && prefetchElement.parentNode) {
            prefetchElement.parentNode.removeChild(prefetchElement);
          }

          const preconnectElement = document.getElementById(preconnectId);
          if (preconnectElement && preconnectElement.parentNode) {
            preconnectElement.parentNode.removeChild(preconnectElement);
          }
        };
      }
    }, [project.video]);

    // Improved video loading logic with progress tracking
    React.useEffect(() => {
      if (!isVisible || !project.video || !videoRef.current) return;

      // Reset error state when retrying
      setVideoError(false);

      // Don't autoload video on slow connections unless user clicks play
      if (isSlowConnection && !userClickedPlay) {
        setIsLoading(false);
        return;
      }

      const loadVideo = () => {
        if (!videoRef.current || videoRef.current.src) return;

        try {
          // Set loading state
          setIsLoading(true);
          setVideoLoaded(false);
          setLoadingProgress(0);

          // Clear any previous source and events before setting a new one
          videoRef.current.removeAttribute("src");
          videoRef.current.load();

          // Add event listeners for loading progress tracking
          const handleProgress = () => {
            if (
              !videoRef.current ||
              !videoRef.current.buffered ||
              videoRef.current.buffered.length === 0
            )
              return;

            const bufferedEnd = videoRef.current.buffered.end(0);
            const duration = videoRef.current.duration;
            if (duration > 0) {
              const progress = Math.round((bufferedEnd / duration) * 100);
              setLoadingProgress(progress);
            }
          };

          // Add event listeners
          const handleCanPlayThrough = () => {
            setIsLoading(false);
            setVideoLoaded(true);
            setVideoError(false);
            setLoadingProgress(100);

            if (
              (project.videoAutoplay || userClickedPlay) &&
              videoRef.current
            ) {
              videoRef.current.play().catch((err) => {
                console.warn("Video play failed:", err);
                setIsPlaying(false);
              });
              setIsPlaying(project.videoAutoplay || userClickedPlay);
            }

            setIsBuffering(false);
          };

          const handleError = (e: Event) => {
            console.error("Video loading error:", e);
            setVideoError(true);
            setIsLoading(false);

            // Retry logic - only retry a limited number of times
            if (retryCount < MAX_RETRIES) {
              setTimeout(() => {
                setRetryCount((prev) => prev + 1);
                loadVideo(); // Try loading again
              }, 2000); // Wait 2 seconds before retrying
            }
          };

          const handleWaiting = () => {
            setIsBuffering(true);
          };

          const handlePlaying = () => {
            setIsBuffering(false);
            setIsPlaying(true);
          };

          // Set quality based on connection
          let videoUrl = project.video as string;

          // Add all event listeners
          videoRef.current.addEventListener(
            "canplaythrough",
            handleCanPlayThrough,
            { once: true }
          );
          videoRef.current.addEventListener("error", handleError);
          videoRef.current.addEventListener("waiting", handleWaiting);
          videoRef.current.addEventListener("playing", handlePlaying);
          videoRef.current.addEventListener("progress", handleProgress);

          // Set the video source - use preload="metadata" for slow connections
          videoRef.current.preload = isSlowConnection ? "metadata" : "auto";
          videoRef.current.src = videoUrl;

          // Set a lower resolution for slow connections
          if (isSlowConnection) {
            videoRef.current.setAttribute("playsinline", "");

            // Set a lower resolution if possible by playing with quality
            if (typeof videoRef.current.querySelector === "function") {
              const videoQuality = (
                videoRef.current as any
              ).getVideoPlaybackQuality?.();
              if (videoQuality) {
                // This is a hint to use a lower quality if available
                (videoRef.current as any).quality = "low";
              }
            }
          }

          // Start loading the video
          videoRef.current.load();

          // Cleanup function to remove event listeners
          return () => {
            if (videoRef.current) {
              videoRef.current.removeEventListener(
                "canplaythrough",
                handleCanPlayThrough
              );
              videoRef.current.removeEventListener("error", handleError);
              videoRef.current.removeEventListener("waiting", handleWaiting);
              videoRef.current.removeEventListener("playing", handlePlaying);
              videoRef.current.removeEventListener("progress", handleProgress);
            }
          };
        } catch (err) {
          console.error("Video init error:", err);
          setVideoError(true);
          setIsLoading(false);
        }
      };

      // Call the load function
      const cleanupFn = loadVideo();

      // Return cleanup function
      return () => {
        cleanupFn && cleanupFn();
      };
    }, [
      isVisible,
      project.video,
      project.videoAutoplay,
      userClickedPlay,
      retryCount,
      isSlowConnection,
    ]);

    // Memory management - unload videos when scrolled far away
    React.useEffect(() => {
      if (!isVisible && videoRef.current && videoRef.current.src) {
        // Create a timer to unload the video after some time
        const unloadTimer = setTimeout(() => {
          // Only unload if still not visible
          if (!isVisible && videoRef.current) {
            const currentSrc = videoRef.current.src;

            // Pause and remove source
            videoRef.current.pause();
            videoRef.current.removeAttribute("src");
            videoRef.current.load(); // Important to release resources

            // Setup intersection observer to reload when coming back into view
            const reloadObserver = new IntersectionObserver(
              (entries) => {
                if (entries[0].isIntersecting && videoRef.current) {
                  // Only reload if user already clicked play or autoplay is enabled
                  if (userClickedPlay || project.videoAutoplay) {
                    videoRef.current.src = currentSrc;
                    videoRef.current.load();
                  }
                  reloadObserver.disconnect();
                }
              },
              { rootMargin: "200px", threshold: 0.1 }
            );

            if (cardRef.current) {
              reloadObserver.observe(cardRef.current);
            }

            // Cleanup the observer after 60 seconds if not triggered
            const observerCleanup = setTimeout(() => {
              reloadObserver.disconnect();
            }, 60000);

            return () => {
              clearTimeout(observerCleanup);
              reloadObserver.disconnect();
            };
          }
        }, 5000); // 5 seconds after going out of view

        return () => {
          clearTimeout(unloadTimer);
        };
      }
    }, [isVisible, userClickedPlay, project.videoAutoplay]);

    // Handle fullscreen change events
    React.useEffect(() => {
      const handleFullscreenChange = () => {
        setIsFullscreen(!!document.fullscreenElement);
      };

      document.addEventListener("fullscreenchange", handleFullscreenChange);
      document.addEventListener(
        "webkitfullscreenchange",
        handleFullscreenChange
      );
      document.addEventListener("mozfullscreenchange", handleFullscreenChange);
      document.addEventListener("MSFullscreenChange", handleFullscreenChange);

      return () => {
        document.removeEventListener(
          "fullscreenchange",
          handleFullscreenChange
        );
        document.removeEventListener(
          "webkitfullscreenchange",
          handleFullscreenChange
        );
        document.removeEventListener(
          "mozfullscreenchange",
          handleFullscreenChange
        );
        document.removeEventListener(
          "MSFullscreenChange",
          handleFullscreenChange
        );
      };
    }, []);

    // Improved play/pause handler with connection awareness
    const handlePlayPause = (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (!videoRef.current) return;

      if (isPlaying) {
        videoRef.current.pause();
        setIsPlaying(false);
      } else {
        setUserClickedPlay(true);

        // Show buffering state immediately for better UI feedback
        setIsBuffering(true);

        // If on slow connection and video hasn't been loaded yet, start loading now
        if (isSlowConnection && !videoRef.current.src && project.video) {
          videoRef.current.src = project.video as string;
          videoRef.current.load();
        }

        if (videoRef.current.readyState >= 3) {
          // Video is ready to play
          videoRef.current
            .play()
            .then(() => {
              setIsPlaying(true);
              setIsBuffering(false);
            })
            .catch((err) => {
              console.warn("Video play error:", err);
              setIsBuffering(false);
            });
        } else {
          // Reset the video to make sure it loads from the beginning
          const currentTime = videoRef.current.currentTime;

          // Only reset if at the beginning to avoid disrupting partial loading
          if (currentTime === 0) {
            videoRef.current.load();
          }

          // Listen for the canplay event
          videoRef.current.addEventListener(
            "canplay",
            () => {
              if (videoRef.current) {
                videoRef.current
                  .play()
                  .then(() => {
                    setIsPlaying(true);
                    setIsBuffering(false);
                  })
                  .catch(() => {
                    setIsBuffering(false);
                  });
              }
            },
            { once: true }
          );
        }
      }
    };

    // Toggle fullscreen handler
    const toggleFullscreen = (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const videoElement = videoRef.current;
      const containerElement = containerRef.current;
      if (!videoElement || !containerElement) return;

      try {
        if (!isFullscreen) {
          // Enter fullscreen
          if (containerElement.requestFullscreen) {
            containerElement.requestFullscreen();
          } else if ((containerElement as any).webkitRequestFullscreen) {
            (containerElement as any).webkitRequestFullscreen();
          } else if ((containerElement as any).msRequestFullscreen) {
            (containerElement as any).msRequestFullscreen();
          }

          // Add class for styling in fullscreen
          containerElement.classList.add("video-fullscreen-container");

          // If video is not playing, start it
          if (!isPlaying && videoElement.paused) {
            videoElement.play().catch((err) => {
              console.warn("Failed to auto-play in fullscreen:", err);
            });
            setIsPlaying(true);
          }
        } else {
          // Exit fullscreen
          if (document.exitFullscreen) {
            document.exitFullscreen();
          } else if ((document as any).webkitExitFullscreen) {
            (document as any).webkitExitFullscreen();
          } else if ((document as any).msExitFullscreen) {
            (document as any).msExitFullscreen();
          }

          // Remove fullscreen class
          containerElement.classList.remove("video-fullscreen-container");
        }
      } catch (err) {
        console.error("Fullscreen error:", err);
      }
    };

    const handleVideoLoaded = () => {
      setIsLoading(false);
      setVideoLoaded(true);
    };

    const handleImageError = () => {
      setImageError(true);
      setIsLoading(false);
    };

    // Add fullscreen styles to handle aspect ratio correctly in fullscreen mode
    React.useEffect(() => {
      // Add CSS for fullscreen container to the document
      if (typeof document !== "undefined") {
        const styleId = "video-fullscreen-styles";
        if (!document.getElementById(styleId)) {
          const styleEl = document.createElement("style");
          styleEl.id = styleId;
          styleEl.innerHTML = `
            .video-fullscreen-container {
              display: flex !important;
              align-items: center !important;
              justify-content: center !important;
              background-color: black !important;
            }
            .video-fullscreen-container video {
              max-width: 90% !important;
              max-height: 90vh !important;
              width: auto !important;
              height: auto !important;
              object-fit: contain !important;
            }
          `;
          document.head.appendChild(styleEl);

          return () => {
            const element = document.getElementById(styleId);
            if (element) element.remove();
          };
        }
      }
    }, []);

    return (
      <div
        ref={cardRef}
        className="h-full w-full bg-gray-950 border border-gray-800 hover:border-gray-700 transition-all shadow-md hover:shadow-lg"
      >
        <div className="h-full flex flex-col">
          <div
            ref={containerRef}
            className="relative w-full overflow-hidden bg-black"
            style={{
              height: isRectangle
                ? isWide
                  ? "40%" // Increased height for wide rectangles
                  : "45%" // Increased height for regular rectangles
                : "50%", // Increased height for squares
              minHeight: isRectangle ? "120px" : "140px", // Increased min-height for better mobile view
              maxHeight: isWide ? "220px" : "260px", // Increased max-height
            }}
          >
            {project.video ? (
              <>
                {/* Animated placeholder for video before loading */}
                {!videoLoaded && !isPlaying && (
                  <div
                    className="absolute inset-0 flex flex-col items-center justify-center z-5"
                    style={{ backgroundColor: placeholderBgColor }}
                  >
                    <Video className="h-10 w-10 text-white/40 mb-2" />
                    <div className="text-white text-xs opacity-60 px-4 text-center">
                      {project.title}
                    </div>
                  </div>
                )}

                {/* Slow connection indicator */}
                {isSlowConnection && !userClickedPlay && (
                  <div className="absolute top-2 left-2 z-20 bg-black/70 text-white text-xs px-2 py-1 rounded-full flex items-center">
                    <WifiOff className="h-3 w-3 mr-1" />
                    <span>Click to load</span>
                  </div>
                )}

                {/* New centralized loading indicator with progress */}
                {(isLoading || isBuffering) && isVisible && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm z-30">
                    <KirbyLoader size="40px" color="#ffffff" />
                    {loadingProgress > 0 && loadingProgress < 100 && (
                      <div className="mt-3 w-24 bg-gray-700 rounded-full h-1.5">
                        <div
                          className="bg-white h-1.5 rounded-full transition-all duration-300"
                          style={{ width: `${loadingProgress}%` }}
                        />
                      </div>
                    )}
                  </div>
                )}

                {videoError && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm z-30">
                    <div className="text-white text-sm text-center p-2">
                      {retryCount < MAX_RETRIES
                        ? "Loading video..."
                        : "Try again later"}
                    </div>
                  </div>
                )}

                {/* Video element - REMOVED dark background div and improved z-index */}
                <video
                  ref={videoRef}
                  preload={isSlowConnection ? "metadata" : "auto"}
                  playsInline
                  autoPlay={false}
                  loop
                  muted
                  className={`w-full h-full object-cover z-10 ${
                    project.showPlayButton ? "" : "pointer-events-none"
                  } ${isFullscreen ? "max-h-screen" : ""}`}
                  onLoadedData={handleVideoLoaded}
                  draggable={false}
                />

                {/* Controls container */}
                {(project.showPlayButton || isSlowConnection) &&
                  !isLoading &&
                  !videoError && (
                    <div
                      className={cn(
                        "absolute inset-0 w-full h-full flex items-center justify-center transition-opacity duration-300",
                        isPlaying
                          ? "opacity-0 hover:opacity-100"
                          : "bg-black/30 hover:bg-black/40",
                        "z-20 group"
                      )}
                    >
                      {/* Play/pause button */}
                      <button
                        onClick={handlePlayPause}
                        className={cn(
                          "p-4 rounded-full transition-all duration-200 shadow-lg",
                          "hover:scale-105 backdrop-blur",
                          isBuffering
                            ? "bg-gray-800/60 scale-90"
                            : "bg-black/60 hover:bg-black/80"
                        )}
                        disabled={isBuffering}
                        aria-label={isPlaying ? "Pause video" : "Play video"}
                      >
                        <div className="flex items-center justify-center w-7 h-7">
                          {isBuffering ? (
                            <KirbyLoader size="28px" color="#ffffff" />
                          ) : isPlaying ? (
                            <Pause className="w-full h-full text-white" />
                          ) : (
                            <Play className="w-full h-full text-white translate-x-0.5" />
                          )}
                        </div>
                      </button>

                      {/* Fullscreen toggle button - only show when playing and hovered */}
                      {(isPlaying || !videoLoaded) && (
                        <button
                          onClick={toggleFullscreen}
                          className={cn(
                            "absolute bottom-3 right-3 p-2 rounded-full",
                            "transition-all duration-200",
                            "bg-black/60 hover:bg-black/80 backdrop-blur",
                            "opacity-0 group-hover:opacity-100",
                            isBuffering && "pointer-events-none"
                          )}
                          aria-label={
                            isFullscreen
                              ? "Exit fullscreen"
                              : "Enter fullscreen"
                          }
                        >
                          {isFullscreen ? (
                            <Minimize className="h-5 w-5 text-white" />
                          ) : (
                            <Maximize className="h-5 w-5 text-white" />
                          )}
                        </button>
                      )}
                    </div>
                  )}
              </>
            ) : project.image ? (
              <>
                {isLoading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/20 backdrop-blur-sm z-10">
                    <KirbyLoader size="40px" color="#ffffff" />
                  </div>
                )}
                {/* REMOVED dark background div for images too */}
                <Image
                  src={project.image}
                  alt={project.title}
                  className="w-full h-full object-cover pointer-events-none z-10"
                  loading={isRectangle || project.featured ? "eager" : "lazy"}
                  priority={isRectangle || project.featured}
                  quality={100}
                  sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                  draggable={false}
                  width={2000}
                  height={2000}
                  unoptimized={project.featured}
                  placeholder="blur"
                  blurDataURL="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+P+/HgAFdQImwCbb1AAAAABJRU5ErkJggg=="
                  onLoad={() => setIsLoading(false)}
                  onError={handleImageError}
                />
              </>
            ) : (
              <div className="flex flex-1 w-full h-full bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900"></div>
            )}

            <div className="absolute top-2 right-2 flex gap-2 z-20">
              {project.github && (
                <a
                  href={project.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1.5 bg-black/70 backdrop-blur-sm rounded-full text-white hover:bg-black"
                >
                  <Github className="h-4 w-4" />
                </a>
              )}
              {project.liveDemo && (
                <a
                  href={project.liveDemo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1.5 bg-black/70 backdrop-blur-sm rounded-full text-white hover:bg-black"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </div>
          </div>

          {/* Content container - Further reduced text size for mobile */}
          <div className="px-2 py-2 sm:px-3 sm:py-2.5 md:p-4 flex flex-col flex-grow justify-between">
            <div className="mb-auto">
              <h3 className="font-semibold text-xs sm:text-sm md:text-base mb-0.5 sm:mb-1 md:mb-2 text-white line-clamp-1">
                {project.title}
              </h3>
              <p
                className={cn(
                  "text-[10px] sm:text-xs md:text-sm text-gray-200 leading-tight", // Even smaller text
                  isRectangle && isWide
                    ? "line-clamp-1 sm:line-clamp-2"
                    : "line-clamp-2 sm:line-clamp-3"
                )}
              >
                {project.description}
              </p>
            </div>

            {/* Tech stack - Even more compact for mobile */}
            <div className="mt-1 sm:mt-1.5 md:mt-2 w-full overflow-hidden">
              {project.technologies && project.technologies.length > 0 && (
                <div className="flex flex-wrap gap-0.5 sm:gap-0.5 md:gap-1 max-w-full">
                  {project.technologies
                    .slice(0, isWide ? 1 : isRectangle ? 2 : 1) // Show fewer on smallest screens
                    .map((tech, index) => (
                      <span
                        key={index}
                        className="inline-block px-0.5 py-0 sm:px-1 sm:py-0.5 bg-gray-800 rounded text-gray-200 text-[7px] sm:text-[8px] md:text-xs whitespace-nowrap"
                      >
                        {tech}
                      </span>
                    ))}
                  {project.technologies.length >
                    (isWide ? 1 : isRectangle ? 2 : 1) && (
                    <span className="inline-block px-0.5 py-0 sm:px-1 sm:py-0.5 bg-gray-800 rounded text-gray-200 text-[7px] sm:text-[8px] md:text-xs">
                      +
                      {project.technologies.length -
                        (isWide ? 1 : isRectangle ? 2 : 1)}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }
);

// Add display name
ProjectCard.displayName = "ProjectCard";

const getProjectIcon = (project: Project) => {
  // Choose icon based on technologies or other properties
  if (project.technologies) {
    if (
      project.technologies.some(
        (t) =>
          t.toLowerCase().includes("react") ||
          t.toLowerCase().includes("vue") ||
          t.toLowerCase().includes("angular")
      )
    ) {
      return <Code className="h-4 w-4" />;
    }
    if (
      project.technologies.some(
        (t) =>
          t.toLowerCase().includes("mobile") ||
          t.toLowerCase().includes("ios") ||
          t.toLowerCase().includes("android")
      )
    ) {
      return <Smartphone className="h-4 w-4" />;
    }
    if (
      project.technologies.some(
        (t) =>
          t.toLowerCase().includes("sql") ||
          t.toLowerCase().includes("mongo") ||
          t.toLowerCase().includes("database")
      )
    ) {
      return <Database className="h-4 w-4" />;
    }
  }

  return <Code className="h-4 w-4" />;
};
