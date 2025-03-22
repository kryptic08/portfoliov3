import { cn } from "@/lib/utils";
import React, { memo } from "react";
import Image from "next/image"; // Make sure we import Next.js Image
import {
  Github,
  ExternalLink,
  Code,
  LayoutDashboard,
  Database,
  Smartphone,
  Play,
  Pause,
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
    <div className="max-w-6xl mx-auto mb-16">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* First row: Rectangle + Square */}
        <div className="md:col-span-2 aspect-[16/10] md:aspect-[2/1] rounded-xl overflow-hidden">
          <ProjectCard project={firstEightProjects[0]} isRectangle={true} />
        </div>
        <div className="aspect-[1/1.2] md:aspect-square rounded-xl overflow-hidden">
          <ProjectCard project={firstEightProjects[1]} />
        </div>

        {/* Second row: Square + Rectangle */}
        <div className="aspect-[1/1.2] md:aspect-square rounded-xl overflow-hidden">
          <ProjectCard project={firstEightProjects[2]} />
        </div>
        <div className="md:col-span-2 aspect-[16/10] md:aspect-[2/1] rounded-xl overflow-hidden">
          <ProjectCard project={firstEightProjects[3]} isRectangle={true} />
        </div>

        {/* Third row: 3 Squares */}
        <div className="aspect-[1/1.2] md:aspect-square rounded-xl overflow-hidden">
          <ProjectCard project={firstEightProjects[4]} />
        </div>
        <div className="aspect-[1/1.2] md:aspect-square rounded-xl overflow-hidden">
          <ProjectCard project={firstEightProjects[5]} />
        </div>
        <div className="aspect-[1/1.2] md:aspect-square rounded-xl overflow-hidden">
          <ProjectCard project={firstEightProjects[6]} />
        </div>

        {/* Fourth row: Rectangle spanning full width */}
        <div className="md:col-span-3 aspect-[16/8] md:aspect-[3/1] rounded-xl overflow-hidden">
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
    const [isVisible, setIsVisible] = React.useState(false);
    const [isLoading, setIsLoading] = React.useState(true);
    const [imageError, setImageError] = React.useState(false);
    const [videoLoaded, setVideoLoaded] = React.useState(false);
    const [isPlaying, setIsPlaying] = React.useState(false);
    const [isBuffering, setIsBuffering] = React.useState(false);
    const [userClickedPlay, setUserClickedPlay] = React.useState(false);

    // Use Intersection Observer to detect when the card is visible
    React.useEffect(() => {
      const currentCard = cardRef.current; // Store ref in variable
      // Create observer with larger rootMargin to preload earlier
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
          rootMargin: "200px", // Increased from 100px to start loading earlier
          threshold: 0.1,
        }
      );

      if (currentCard) {
        observer.observe(currentCard);
      }

      return () => {
        if (currentCard) {
          // Ensure we properly clean up the observer
          observer.unobserve(currentCard);
        }
        // Explicitly disconnect the observer to prevent memory leaks
        observer.disconnect();
      };
    }, []);

    // Optimize video loading
    React.useEffect(() => {
      if (isVisible && project.video && videoRef.current) {
        const playVideo = () => {
          // Only set the video source when it's visible
          if (videoRef.current && !videoRef.current.src && isVisible) {
            videoRef.current.src = project.video as string;
            videoRef.current.load();

            // Listen for the canplaythrough event to know when the video can play without buffering
            videoRef.current.addEventListener(
              "canplaythrough",
              () => {
                if (videoRef.current) {
                  if (project.videoAutoplay || userClickedPlay) {
                    videoRef.current.play().catch(() => {});
                    setIsPlaying(true);
                  }
                  setIsBuffering(false);
                }
              },
              { once: true }
            );

            // Listen for waiting events to show buffering state
            videoRef.current.addEventListener("waiting", () => {
              setIsBuffering(true);
            });

            // Listen for playing events to hide buffering state
            videoRef.current.addEventListener("playing", () => {
              setIsBuffering(false);
            });
          }
        };

        playVideo();
      }
    }, [isVisible, project.video, project.videoAutoplay, userClickedPlay]);

    // If no longer visible, consider removing src to free up memory
    if (!isVisible && videoRef.current && videoRef.current.src) {
      const currentSrc = videoRef.current.src;
      const resetSrcAfterInvisible = () => {
        // Only reset if it's been invisible for a while (scrolled far away)
        if (!isVisible && videoRef.current) {
          videoRef.current.src = "";

          // Setup to reload when visible again
          const observer = new IntersectionObserver((entries) => {
            if (entries[0].isIntersecting && videoRef.current) {
              videoRef.current.src = currentSrc;
              observer.disconnect();
            }
          });

          if (cardRef.current) observer.observe(cardRef.current);
        }
      };

      // Wait a bit before unloading to avoid flickering during normal scrolling
      setTimeout(resetSrcAfterInvisible, 5000);
    }

    const handlePlayPause = (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (videoRef.current) {
        if (isPlaying) {
          videoRef.current.pause();
          setIsPlaying(false);
        } else {
          setUserClickedPlay(true);

          // Check if video is ready to play
          if (videoRef.current.readyState >= 3) {
            // Video is ready to play
            videoRef.current.play().catch(() => {});
            setIsPlaying(true);
            setIsBuffering(false);
          } else {
            // Video needs to load more data
            setIsBuffering(true);
            videoRef.current.load();

            // Try to play the video when it has enough data
            videoRef.current.addEventListener(
              "canplay",
              () => {
                if (videoRef.current) {
                  videoRef.current.play().catch(() => {});
                  setIsPlaying(true);
                  setIsBuffering(false);
                }
              },
              { once: true }
            );
          }
        }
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

    // Simplified without poster fallbacks
    const getPosterImage = () => {
      if (project.image) return project.image;
      return "";
    };

    return (
      <div
        ref={cardRef}
        className="h-full w-full bg-gray-950 border border-gray-800 hover:border-gray-700 transition-all shadow-md hover:shadow-lg"
      >
        <div className="h-full flex flex-col">
          <div
            className="relative w-full overflow-hidden"
            style={{
              height: isRectangle
                ? isWide
                  ? "30%"
                  : "35%" // Even smaller for rectangles
                : "40%", // Smaller for squares
              minHeight: "60px",
              maxHeight: isWide ? "180px" : "220px",
            }}
          >
            {project.video ? (
              <>
                {(isLoading || isBuffering) && isVisible && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/30 backdrop-blur-sm z-10">
                    <KirbyLoader size="50px" color="#ffffff" />
                  </div>
                )}
                <video
                  ref={videoRef}
                  // Preload metadata to speed up initial loading
                  preload="metadata"
                  autoPlay={false}
                  loop
                  muted
                  playsInline
                  className={`w-full h-full object-cover ${
                    project.showPlayButton ? "" : "pointer-events-none"
                  }`}
                  onLoadedData={handleVideoLoaded}
                  onError={() => setIsLoading(false)}
                  draggable={false}
                />
                {project.showPlayButton && !isLoading && (
                  <button
                    onClick={handlePlayPause}
                    className="absolute inset-0 w-full h-full flex items-center justify-center bg-black/30 hover:bg-black/40 transition-colors z-20"
                    disabled={isBuffering}
                  >
                    <div
                      className={`p-3 rounded-full ${
                        isBuffering ? "bg-gray-700/50" : "bg-white/20"
                      } backdrop-blur-md transition-colors`}
                    >
                      {isBuffering ? (
                        <KirbyLoader size="24px" color="#ffffff" />
                      ) : isPlaying ? (
                        <Pause className="h-6 w-6 text-white" />
                      ) : (
                        <Play className="h-6 w-6 text-white" />
                      )}
                    </div>
                  </button>
                )}
              </>
            ) : project.image ? (
              <>
                {isLoading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/20 backdrop-blur-sm z-10">
                    <KirbyLoader size="40px" color="#ffffff" />
                  </div>
                )}
                <Image
                  src={project.image}
                  alt={project.title}
                  className="w-full h-full object-cover pointer-events-none"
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

          <div className="p-4 flex flex-col flex-grow justify-between min-h-[250px] sm:min-h-[150px]">
            <div className="mb-auto">
              <h3 className="font-semibold text-base sm:text-lg mb-2 text-white line-clamp-1">
                {project.title}
              </h3>
              <p
                className={cn(
                  "text-sm text-gray-200 leading-tight", // tighter leading
                  isRectangle && isWide
                    ? "line-clamp-2 sm:line-clamp-1"
                    : "line-clamp-2 sm:line-clamp-3"
                )}
              >
                {project.description}
              </p>
            </div>

            <div className="mt-3 flex flex-wrap gap-1">
              {project.technologies && project.technologies.length > 0 && (
                <div className="w-full flex flex-wrap gap-1">
                  {project.technologies
                    .slice(0, isWide ? 2 : 2)
                    .map((tech, index) => (
                      <span
                        key={index}
                        className="px-1 py-0.5 bg-gray-800 rounded text-gray-200 text-[10px] sm:text-xs whitespace-nowrap"
                      >
                        {tech}
                      </span>
                    ))}
                  {project.technologies.length > 2 && (
                    <span className="px-1 py-0.5 bg-gray-800 rounded text-gray-200 text-[10px] sm:text-xs">
                      +{project.technologies.length - 2}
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
