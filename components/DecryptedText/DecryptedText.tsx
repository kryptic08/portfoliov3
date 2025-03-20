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

  // More robust name detection for word-based highlighting
  const normalizedText = text.toLowerCase();
  const namesToDetect = ["kirby", "cope"];
  const hasKirbyCope =
    normalizedText.includes("kirby") && normalizedText.includes("cope");

  // Add all hover media words to detection
  const allSpecialWords = [
    ...namesToDetect,
    ...hoverMedia.map((item) => item.word.toLowerCase()),
  ];

  useEffect(() => {
    let interval: number;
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
      interval = setInterval(() => {
        setRevealedIndices((prevRevealed) => {
          if (sequential) {
            if (prevRevealed.size < text.length) {
              const nextIndex = getNextIndex(prevRevealed);
              const newRevealed = new Set(prevRevealed);
              newRevealed.add(nextIndex);
              setDisplayText(shuffleText(text, newRevealed));
              return newRevealed;
            } else {
              clearInterval(interval);
              setIsScrambling(false);
              return prevRevealed;
            }
          } else {
            setDisplayText(shuffleText(text, prevRevealed));
            currentIteration++;
            if (currentIteration >= maxIterations) {
              clearInterval(interval);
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
      if (interval) clearInterval(interval);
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

  return (
    <motion.span
      ref={containerRef}
      className={`inline-block whitespace-pre-wrap font-jetbrains ${parentClassName}`}
      onMouseMove={
        hasKirbyCope || hoverMedia.length > 0 ? handleMouseMove : undefined
      }
      {...props}
    >
      <span className="sr-only">{displayText}</span>

      <span aria-hidden="true">
        {/* Split by words instead of characters for better highlighting */}
        {displayText.split(/(\s+)/).map((word, wordIndex) => {
          const normalizedWord = word.toLowerCase().replace(/[.,;!?]$/, ""); // Remove trailing punctuation
          const isRevealedOrDone = !isScrambling;

          // Check if word is a special word (name or custom hover media)
          const isPartOfName = namesToDetect.includes(normalizedWord.trim());
          const matchedMedia = hoverMedia.find(
            (item) => normalizedWord.trim() === item.word.toLowerCase()
          );
          const isSpecialWord = isPartOfName || !!matchedMedia;

          // Base styles - always use full opacity white text during decryption
          const wordStyles = `${className} ${
            isSpecialWord ? "cursor-pointer relative font-bold " : ""
          } ${
            isPartOfName ? "text-red-500" : matchedMedia ? "text-red-500" : ""
          }`;

          // If it's not a special word, render it as a whole unit
          if (!isSpecialWord) {
            return (
              <span
                key={`word-${wordIndex}`}
                style={{ fontSize: textSize, lineHeight: "inherit" }}
                className={wordStyles}
              >
                {word}
              </span>
            );
          }

          // For special words, add hover functionality
          return (
            <span
              key={`word-${wordIndex}`}
              style={{ fontSize: textSize, lineHeight: "inherit" }}
              className={wordStyles}
              onMouseEnter={() => handleMouseEnter(matchedMedia || undefined)}
              onMouseLeave={handleMouseLeave}
            >
              {word}
            </span>
          );
        })}
      </span>

      {/* Position image directly above the cursor for profile image (circular) */}
      {showImageOnHover && isHovering && !activeMedia && (
        <div
          className="fixed pointer-events-none z-[9999] rounded-full overflow-hidden shadow-lg"
          style={{
            left: `${mousePosition.x}px`,
            // Position directly above cursor by subtracting height + margin from Y position
            top: `${mousePosition.y - 570}px`,
            transform: "translateX(-50%)", // Only center horizontally
            width: "250px",
            height: "250px",
            opacity: 1,
            visibility: "visible",
            backgroundColor: "white",
            boxShadow: "0 10px 25px rgba(0,0,0,0.3)",
            animation: "fadeIn 0.5s ease-out",
            transform: "translateX(-50%) scale(1.1)", // Add zoom effect
            transition: "transform 0.5s ease-out", // Smooth zoom transition
          }}
        >
          <Image
            src={imageUrl}
            alt="Kirby Cope"
            width={250}
            height={250}
            className="object-cover scale-125" // Further zoom in the image
            priority
            unoptimized
          />
        </div>
      )}

      {/* Position custom media (rectangular) */}
      {isHovering && activeMedia && (
        <div
          className="fixed pointer-events-none z-[9999] overflow-hidden"
          style={{
            left: `${mousePosition.x}px`,
            top: `${mousePosition.y - 400}px`,
            transform: "translateX(-50%)",
            opacity: 1,
            visibility: "visible",
            animation: "fadeIn 0.5s ease-out",
            width: "200px", // Reduced width
            height: "200px", // Reduced height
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
      `}</style>
    </motion.span>
  );
}
