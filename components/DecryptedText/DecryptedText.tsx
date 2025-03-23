import { useEffect, useState, useRef } from "react";
import { motion } from "framer-motion";
import Image from "next/image";

interface HoverMedia {
  word: string;
  media: string;
  type: "image" | "video";
  alt?: string;
}

interface DecryptedTextProps {
  text: string;
  speed?: number;
  maxIterations?: number;
  sequential?: boolean;
  revealDirection?: "start" | "end" | "center";
  useOriginalCharsOnly?: boolean;
  characters?: string;
  className?: string;
  encryptedClassName?: string;
  parentClassName?: string;
  animateOn?: "view" | "hover";
  textSize?: string;
  showImageOnHover?: boolean;
  imageUrl?: string;
  hoverMedia?: HoverMedia[];
  [key: string]: any;
}

export default function DecryptedText({
  text,
  speed = 50,
  maxIterations = 10,
  sequential = false,
  revealDirection = "start",
  useOriginalCharsOnly = false,
  characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",
  className = "",
  parentClassName = "",
  encryptedClassName = "",
  animateOn = "view",
  textSize = "1.2em", // Default to slightly larger text
  showImageOnHover = false,
  imageUrl = "/tit.png", // Default image path, update with your actual image
  hoverMedia = [], // New prop for multiple hover words with media
  ...props
}: DecryptedTextProps) {
  const [displayText, setDisplayText] = useState<string>(text);
  const [isScrambling, setIsScrambling] = useState<boolean>(false);
  const [revealedIndices, setRevealedIndices] = useState<Set<number>>(
    new Set()
  );
  const [hasAnimated, setHasAnimated] = useState<boolean>(false);
  const containerRef = useRef<HTMLSpanElement>(null);

  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [isHovering, setIsHovering] = useState(false);
  const [activeMedia, setActiveMedia] = useState<HoverMedia | null>(null);

  const handleMouseMove = (e: React.MouseEvent) => {
    setMousePosition({ x: e.clientX, y: e.clientY });
  };

  const handleMouseEnter = (media?: HoverMedia) => {
    setIsHovering(true);
    if (media) {
      setActiveMedia(media);
    }
  };

  const handleMouseLeave = () => {
    setIsHovering(false);
    setActiveMedia(null);
  };

  // Improved words detection for better highlighting - more comprehensive list
  const namesToDetect = ["kirby", "cope", "design", "animation", "coding"];

  // Function to check if a word should be highlighted
  const shouldHighlight = (
    word: string
  ): { highlight: boolean; media?: HoverMedia } => {
    // Remove any punctuation and convert to lowercase for comparison
    const cleanWord = word
      .toLowerCase()
      .replace(/[.,;!?]$/g, "")
      .trim();

    // First check if it matches a hover media word (this takes precedence)
    const matchedMedia = hoverMedia.find(
      (item) => cleanWord === item.word.toLowerCase()
    );

    if (matchedMedia) {
      return { highlight: true, media: matchedMedia };
    }

    // Then check if it's one of the name parts (Kirby, Cope)
    if (namesToDetect.includes(cleanWord)) {
      return { highlight: true };
    }

    return { highlight: false };
  };

  useEffect(() => {
    let intervalId: NodeJS.Timeout | null = null;
    let currentIteration = 0;

    const getNextIndex = (revealedSet: Set<number>): number => {
      const textLength = text.length;
      switch (revealDirection) {
        case "start":
          return revealedSet.size;
        case "end":
          return textLength - 1 - revealedSet.size;
        case "center": {
          const middle = Math.floor(textLength / 2);
          const offset = Math.floor(revealedSet.size / 2);
          const nextIndex =
            revealedSet.size % 2 === 0 ? middle + offset : middle - offset - 1;

          if (
            nextIndex >= 0 &&
            nextIndex < textLength &&
            !revealedSet.has(nextIndex)
          ) {
            return nextIndex;
          }
          for (let i = 0; i < textLength; i++) {
            if (!revealedSet.has(i)) return i;
          }
          return 0;
        }
        default:
          return revealedSet.size;
      }
    };

    const availableChars = useOriginalCharsOnly
      ? Array.from(new Set(text.split(""))).filter((char) => char !== " ")
      : characters.split("");

    const shuffleText = (
      originalText: string,
      currentRevealed: Set<number>
    ): string => {
      if (useOriginalCharsOnly) {
        const positions = originalText.split("").map((char, i) => ({
          char,
          isSpace: char === " ",
          index: i,
          isRevealed: currentRevealed.has(i),
        }));

        const nonSpaceChars = positions
          .filter((p) => !p.isSpace && !p.isRevealed)
          .map((p) => p.char);

        for (let i = nonSpaceChars.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [nonSpaceChars[i], nonSpaceChars[j]] = [
            nonSpaceChars[j],
            nonSpaceChars[i],
          ];
        }

        let charIndex = 0;
        return positions
          .map((p) => {
            if (p.isSpace) return " ";
            if (p.isRevealed) return originalText[p.index];
            return nonSpaceChars[charIndex++];
          })
          .join("");
      } else {
        return originalText
          .split("")
          .map((char, i) => {
            if (char === " ") return " ";
            if (currentRevealed.has(i)) return originalText[i];
            return availableChars[
              Math.floor(Math.random() * availableChars.length)
            ];
          })
          .join("");
      }
    };

    if (isScrambling) {
      intervalId = setInterval(() => {
        setRevealedIndices((prevRevealed) => {
          if (sequential) {
            if (prevRevealed.size < text.length) {
              const nextIndex = getNextIndex(prevRevealed);
              const newRevealed = new Set(prevRevealed);
              newRevealed.add(nextIndex);
              setDisplayText(shuffleText(text, newRevealed));
              return newRevealed;
            } else {
              if (intervalId) clearInterval(intervalId);
              setIsScrambling(false);
              return prevRevealed;
            }
          } else {
            setDisplayText(shuffleText(text, prevRevealed));
            currentIteration++;
            if (currentIteration >= maxIterations) {
              if (intervalId) clearInterval(intervalId);
              setIsScrambling(false);
              setDisplayText(text);
            }
            return prevRevealed;
          }
        });
      }, speed);
    } else {
      setDisplayText(text);
      setRevealedIndices(new Set());
      setIsScrambling(false);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [
    isScrambling,
    text,
    speed,
    maxIterations,
    sequential,
    revealDirection,
    characters,
    useOriginalCharsOnly,
  ]);

  useEffect(() => {
    const observerCallback = (entries: IntersectionObserverEntry[]) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && !hasAnimated) {
          setIsScrambling(true);
          setHasAnimated(true);
        }
      });
    };

    const observerOptions = {
      root: null,
      rootMargin: "0px",
      threshold: 0.1,
    };

    const observer = new IntersectionObserver(
      observerCallback,
      observerOptions
    );
    const currentRef = containerRef.current;
    if (currentRef) {
      observer.observe(currentRef);
    }

    return () => {
      if (currentRef) observer.unobserve(currentRef);
    };
  }, [hasAnimated]);

  // Optimize hover media loading
  useEffect(() => {
    if (hoverMedia.length > 0) {
      // Preload only the first hover media item in priority
      const firstMedia = hoverMedia[0];
      if (firstMedia.type === "image") {
        // Use the browser's native Image constructor instead of Next.js Image
        const img = new window.Image();
        img.src = firstMedia.media;
      }

      // Load the rest during idle time
      if (typeof requestIdleCallback !== "undefined") {
        requestIdleCallback(() => {
          hoverMedia.slice(1).forEach((media) => {
            if (media.type === "image") {
              const img = new window.Image();
              img.src = media.media;
            }
          });
        });
      }
    }
  }, [hoverMedia]);

  return (
    <motion.span
      ref={containerRef}
      className={`inline-block whitespace-pre-wrap font-jetbrains ${parentClassName}`}
      onMouseMove={handleMouseMove}
      {...props}
    >
      <span className="sr-only">{displayText}</span>

      <span aria-hidden="true">
        {/* Improved text splitting for better word detection */}
        {displayText.split(/(\s+)/).map((word, wordIndex) => {
          const isRevealedOrDone = !isScrambling;
          const { highlight, media } = shouldHighlight(word);

          // Modified styling - solid underline instead of dotted
          const wordStyles = `${className} ${
            highlight
              ? "cursor-pointer relative font-bold text-blue-500 transition-all duration-300 transform hover:scale-110 underline hover:text-blue-400"
              : ""
          }`;

          return (
            <span
              key={`word-${wordIndex}`}
              style={{ fontSize: textSize, lineHeight: "inherit" }}
              className={wordStyles}
              onMouseEnter={() => highlight && handleMouseEnter(media)}
              onMouseLeave={highlight ? handleMouseLeave : undefined}
              title={highlight ? "Hover to see more" : undefined}
            >
              {word}
            </span>
          );
        })}
      </span>

      {/* Only show default image when hovering on names WITHOUT specific media */}
      {showImageOnHover && isHovering && !activeMedia && (
        <div
          className="fixed pointer-events-none z-[9999] rounded-full overflow-hidden shadow-lg bg-white p-2"
          style={{
            left: `${mousePosition.x}px`,
            top: `${mousePosition.y - 570}px`,
            width: "280px", // Increased to account for padding
            height: "280px", // Increased to account for padding
            opacity: 1,
            visibility: "visible",
            boxShadow: "0 10px 25px rgba(0,0,0,0.3)",
            animation: "bounceIn 0.5s cubic-bezier(0.68, -0.55, 0.265, 1.55)",
            transform: "translateX(-50%)",
            transition: "transform 0.3s ease-out",
          }}
        >
          <div className="w-full h-full rounded-full overflow-hidden">
            <Image
              src={imageUrl}
              alt="Kirby Cope"
              width={250}
              height={250}
              className="object-cover w-full h-full scale-125"
              priority
              unoptimized
            />
          </div>
        </div>
      )}

      {/* Show specific media for design, animation, coding */}
      {isHovering && activeMedia && (
        <div
          className="fixed pointer-events-none z-[9999] overflow-hidden"
          style={{
            left: `${mousePosition.x}px`,
            top: `${mousePosition.y - 400}px`,
            transform: "translateX(-50%)",
            opacity: 1,
            visibility: "visible",
            animation: "bounceIn 0.5s cubic-bezier(0.68, -0.55, 0.265, 1.55)", // Changed animation
            width: "200px",
            height: "200px",
          }}
        >
          {activeMedia.type === "image" ? (
            <Image
              src={activeMedia.media}
              alt={activeMedia.alt || activeMedia.word}
              width={200}
              height={200}
              style={{ objectFit: "contain" }} // Use object-fit: contain to prevent cropping
              priority
              unoptimized
            />
          ) : (
            <video
              src={activeMedia.media}
              autoPlay
              loop
              muted
              className="w-full h-full object-contain"
            />
          )}
        </div>
      )}

      <style jsx global>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateX(-50%) translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
          }
        }

        @keyframes bounceIn {
          0% {
            opacity: 0;
            transform: translateX(-50%) scale(0.3);
          }
          50% {
            opacity: 0.9;
            transform: translateX(-50%) scale(1.1);
          }
          70% {
            transform: translateX(-50%) scale(0.9);
          }
          100% {
            opacity: 1;
            transform: translateX(-50%) scale(1);
          }
        }
      `}</style>
    </motion.span>
  );
}
