import { cn } from "@/lib/utils";
import React, { memo, useEffect, useState } from "react";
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
  MoreHorizontal,
  ChevronDown,
  ChevronUp,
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

// This is a video optimization hook to handle memory more efficiently
function useVideoOptimization() {
  const [activeVideos] = React.useState(new Set());

  // Add video to active videos set
  const registerVideo = (video: HTMLVideoElement) => {
    if (video && !activeVideos.has(video)) {
      activeVideos.add(video);
    }
  };

  // Remove video from active videos set
  const unregisterVideo = (video: HTMLVideoElement) => {
    if (video && activeVideos.has(video)) {
      activeVideos.delete(video);
    }
  };

  // Pause all videos except the current one
  const pauseOthers = (current: HTMLVideoElement) => {
    activeVideos.forEach((video) => {
      if (video !== current && !(video as HTMLVideoElement).paused) {
        (video as HTMLVideoElement).pause();
      }
    });
  };

  React.useEffect(() => {
    // Cleanup on unmount - pause all videos
    return () => {
      activeVideos.forEach((video) => {
        if (!(video as HTMLVideoElement).paused) {
          (video as HTMLVideoElement).pause();
        }
      });
    };
  }, []);

  return { registerVideo, unregisterVideo, pauseOthers };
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
    <div className="max-w-6xl mx-auto mb-16 px-2 sm:px-4 md:px-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 md:gap-5">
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
    const [touchTimestamp, setTouchTimestamp] = React.useState<number>(0);
    const [showControls, setShowControls] = React.useState(true);
    const [isMouseMoving, setIsMouseMoving] = React.useState(false);
    const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);
    const [isCardExpanded, setIsCardExpanded] = useState(false);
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

    // Video optimization
    const { registerVideo, unregisterVideo, pauseOthers } =
      useVideoOptimization();

    // User interaction throttling to prevent excessive updates
    const throttleTimeout = React.useRef<NodeJS.Timeout | null>(null);

    // More aggressive throttling for mobile
    const isMobile = React.useMemo(() => {
      if (typeof window !== "undefined") {
        return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
          navigator.userAgent
        );
      }
      return false;
    }, []);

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
          rootMargin: "200px", // Reduced for better performance
          threshold: 0.1, // Lowered threshold to detect earlier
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

      // Prevent loading on mobile until explicitly requested
      if ((isSlowConnection || isMobile) && !userClickedPlay) {
        setIsLoading(false);
        return;
      }

      // Register this video for global management
      registerVideo(videoRef.current);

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

          // More efficient event handling
          const handleProgress = () => {
            // Skip progress updates on mobile to reduce UI updates
            if (isMobile) return;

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
            // Batch state updates to reduce render cycles
            const updates = () => {
              setIsLoading(false);
              setVideoLoaded(true);
              setVideoError(false);
              setLoadingProgress(100);
              setIsBuffering(false);
            };

            // Batch updates in a single tick to prevent multiple renders
            requestAnimationFrame(updates);

            if (
              (project.videoAutoplay || userClickedPlay) &&
              videoRef.current
            ) {
              videoRef.current.play().catch(() => {
                setIsPlaying(false);
              });
              setIsPlaying(project.videoAutoplay || userClickedPlay);
            }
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

          // Special mobile optimizations
          if (isMobile) {
            // Reduce video load impact on mobile
            videoRef.current.preload = "metadata";
            videoRef.current.playsInline = true;
            videoRef.current.muted = true;

            // Disable smooth animations that might cause jank
            if (videoRef.current.style) {
              videoRef.current.style.transition = "none";
            }
          }

          // Set the video source with optimized settings - fixed type safety
          if (project.video) {
            videoRef.current.src = project.video;

            // Use reduced resolution for mobile
            if (isMobile || isSlowConnection) {
              videoRef.current.setAttribute("playsinline", "");

              // Add mobile playback optimizations with proper type checks
              if (videoRef.current.canPlayType("video/webm")) {
                // Use lower resolution WEBM on supported devices
                if (
                  typeof project.video === "string" &&
                  project.video.endsWith(".mp4")
                ) {
                  videoRef.current.src = project.video.replace(
                    ".mp4",
                    "-mobile.webm"
                  );
                }
              }
            }
          }

          // Start loading the video with optimized settings
          if (isMobile) {
            // Delay load slightly to prevent UI jank during initial render
            setTimeout(() => {
              if (videoRef.current) videoRef.current.load();
            }, 50);
          } else {
            videoRef.current.load();
          }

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
        // Unregister and cleanup when component unmounts
        if (videoRef.current) {
          unregisterVideo(videoRef.current);
          cleanupFn && cleanupFn();
        }
      };
    }, [
      isVisible,
      project.video,
      project.videoAutoplay,
      userClickedPlay,
      retryCount,
      isSlowConnection,
      registerVideo,
      unregisterVideo,
      isMobile,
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

    // Unified user interaction handler for both mobile and desktop
    const handleUserInteraction = React.useCallback(() => {
      if (throttleTimeout.current) return;

      // Update states with requestAnimationFrame on mobile to reduce jank
      if (isMobile) {
        requestAnimationFrame(() => {
          setShowControls(true);
          setIsMouseMoving(true);
          setTouchTimestamp(Date.now());
        });
      } else {
        // Direct updates for desktop for better responsiveness
        setShowControls(true);
        setIsMouseMoving(true);
        setTouchTimestamp(Date.now());
      }

      // More aggressive throttling on mobile
      const throttleTime = isMobile ? 100 : 50;

      throttleTimeout.current = setTimeout(() => {
        throttleTimeout.current = null;
      }, throttleTime);
    }, [isMobile]);

    // Clean up throttle timeout
    React.useEffect(() => {
      return () => {
        if (throttleTimeout.current) {
          clearTimeout(throttleTimeout.current);
        }
      };
    }, []);

    // Unified play/pause handler with mobile optimizations
    const handlePlayPause = React.useCallback(
      (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();

        if (!videoRef.current) return;

        if (isPlaying) {
          videoRef.current.pause();
          setIsPlaying(false);
        } else {
          setUserClickedPlay(true);
          setIsBuffering(true);

          // Pause other videos to prevent performance issues
          pauseOthers(videoRef.current);

          // Handle differently for mobile devices to optimize performance
          if (isMobile) {
            if (!videoRef.current.src && project.video) {
              videoRef.current.src = project.video;
              videoRef.current.setAttribute("playsinline", "");
              videoRef.current.load();
            }

            // Simple play with minimal animations for mobile
            videoRef.current
              .play()
              .then(() => {
                requestAnimationFrame(() => {
                  setIsPlaying(true);
                  setIsBuffering(false);
                });
              })
              .catch(() => {
                setIsBuffering(false);
              });
          } else {
            // More sophisticated desktop approach
            if (isSlowConnection && !videoRef.current.src && project.video) {
              videoRef.current.src = project.video as string;
              videoRef.current.load();
            }

            if (videoRef.current.readyState >= 3) {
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
              const currentTime = videoRef.current.currentTime;
              if (currentTime === 0) {
                videoRef.current.load();
              }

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
        }
      },
      [isPlaying, project.video, pauseOthers, isMobile, isSlowConnection]
    );

    const handleVideoLoaded = () => {
      setIsLoading(false);
      setVideoLoaded(true);
    };

    const handleImageError = () => {
      setImageError(true);
      setIsLoading(false);
    };

    // Optimize video appearance for mobile
    const videoClassNames = React.useMemo(() => {
      return cn(
        "w-full h-full z-10",
        isMobile ? "object-contain" : "object-cover",
        project.showPlayButton ? "" : "pointer-events-none",
        isMobile ? "" : "will-change-transform"
      );
    }, [isMobile, project.showPlayButton]);

    // Toggle description expansion
    const toggleDescription = (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDescriptionExpanded(!isDescriptionExpanded);
    };

    // Toggle card expansion for better mobile reading
    const toggleCardExpansion = (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsCardExpanded(!isCardExpanded);
    };

    return (
      <div
        ref={cardRef}
        className={cn(
          "h-full w-full bg-gray-950 border border-gray-800 hover:border-gray-700 transition-all shadow-md hover:shadow-lg relative",
          isCardExpanded &&
            isMobile &&
            "fixed inset-0 z-50 min-h-screen overflow-auto"
        )}
      >
        <div className="h-full flex flex-col">
          <div
            ref={containerRef}
            className={cn(
              "relative w-full overflow-hidden bg-black",
              !isMobile && "will-change-transform",
              isCardExpanded && isMobile && "h-48"
            )}
            style={{
              height: isRectangle
                ? isWide
                  ? "40%" // Increased height for wide rectangles
                  : "45%" // Increased height for regular rectangles
                : "50%", // Increased height for squares
              minHeight: isRectangle ? "100px" : "120px", // Reduced for smaller screens
              maxHeight: isWide ? "220px" : "260px", // Increased max-height
              // Only use transform on desktop
              transform: isMobile ? "none" : "translateZ(0)",
            }}
            onTouchStart={handleUserInteraction}
            onMouseMove={isMobile ? undefined : handleUserInteraction} // Skip on mobile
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

                {/* Optimized video element for mobile */}
                <video
                  ref={videoRef}
                  preload="none" // Don't preload until we need to
                  playsInline
                  autoPlay={false}
                  loop
                  muted
                  className={videoClassNames}
                  onLoadedData={handleVideoLoaded}
                  style={{ transform: isMobile ? "none" : "translateZ(0)" }}
                  draggable={false}
                />

                {/* Controls container with mouse movement and touch detection */}
                {(project.showPlayButton || isSlowConnection) &&
                  !isLoading &&
                  !videoError && (
                    <div
                      className={cn(
                        "absolute inset-0 w-full h-full flex items-center justify-center transition-opacity duration-300",
                        isPlaying
                          ? "opacity-0 hover:opacity-100"
                          : "bg-black/30 hover:bg-black/40",
                        "z-20 group will-change-opacity"
                      )}
                      onClick={(e) => {
                        // Prevent multiple handlers firing
                        e.stopPropagation();
                      }}
                      onTouchStart={(e) => {
                        e.stopPropagation();
                      }}
                      onMouseMove={
                        isMobile
                          ? undefined
                          : (e) => {
                              e.stopPropagation();
                              handleUserInteraction();
                            }
                      }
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

          {/* Improved Content container with expandable description */}
          <div
            className={cn(
              "px-2 py-2 sm:px-3 sm:py-2.5 md:p-4 flex flex-col flex-grow justify-between",
              isCardExpanded && "p-4 overflow-auto"
            )}
          >
            <div className="mb-1.5 sm:mb-auto">
              {/* Improved title bar with better mobile controls */}
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-semibold text-xs sm:text-sm md:text-base text-white break-words pr-3">
                  {project.title}
                </h3>

                {/* Better expand button for mobile */}
                {project.description && project.description.length > 50 && (
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setIsCardExpanded(!isCardExpanded);
                    }}
                    className="text-gray-400 hover:text-white p-1.5 rounded-full bg-gray-800/50 flex-shrink-0 hover:bg-gray-700/50 transition-colors"
                    aria-label={isCardExpanded ? "Collapse" : "Expand"}
                  >
                    {isCardExpanded ? (
                      <ChevronUp className="h-3 w-3" />
                    ) : (
                      <ChevronDown className="h-3 w-3" />
                    )}
                  </button>
                )}
              </div>

              {/* Improved description display with better typography */}
              <p
                className={cn(
                  "text-[10px] sm:text-xs md:text-sm text-gray-200 leading-relaxed break-words mb-3",
                  !isCardExpanded &&
                    (isRectangle && isWide
                      ? "line-clamp-1 sm:line-clamp-2"
                      : "line-clamp-2 sm:line-clamp-3"),
                  isCardExpanded && "text-[11px] sm:text-xs"
                )}
              >
                {project.description}
              </p>
            </div>

            {/* Technology tags with better visibility and spacing */}
            <div className="w-full mt-auto">
              {project.technologies && project.technologies.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {project.technologies.map((tech, index) => (
                    <span
                      key={index}
                      className={cn(
                        "inline-block px-2 py-0.5 bg-gray-800 rounded-md text-gray-200 text-[8px] sm:text-[9px] whitespace-nowrap",
                        !isCardExpanded &&
                          !isMobile &&
                          index >= (isWide ? 3 : 4) &&
                          "opacity-80",
                        isCardExpanded && "bg-gray-800/80"
                      )}
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Close button for expanded cards */}
            {isCardExpanded && (
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsCardExpanded(false);
                }}
                className="mt-4 py-1.5 px-3 bg-gray-800 text-white text-xs rounded flex items-center justify-center hover:bg-gray-700 transition-colors mx-auto"
              >
                Close
              </button>
            )}
          </div>
        </div>
      </div>
    );
  },
  // Add more specific props comparison to prevent unnecessary re-renders
  (prevProps, nextProps) => {
    return (
      prevProps.project.title === nextProps.project.title &&
      prevProps.project.description === nextProps.project.description &&
      prevProps.project.video === nextProps.project.video &&
      prevProps.project.image === nextProps.project.image &&
      prevProps.isRectangle === nextProps.isRectangle &&
      prevProps.isWide === nextProps.isWide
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
