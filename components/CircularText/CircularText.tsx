import React, { useEffect, useRef, useState } from "react";
import { motion, useAnimation, useInView } from "framer-motion";
import { useTheme } from "@/context/ThemeProvider";

interface CircularTextProps {
  text: string;
  spinDuration?: number;
  onHover?: "slowDown" | "speedUp" | "pause" | "goBonkers";
  className?: string;
}

const getRotationTransition = (
  duration: number,
  from: number,
  loop: boolean = true
) => ({
  from: from,
  to: from + 360,
  ease: "linear",
  duration: duration,
  type: "tween",
  repeat: loop ? Infinity : 0,
});

const getTransition = (duration: number, from: number) => ({
  rotate: getRotationTransition(duration, from),
  scale: {
    type: "spring",
    damping: 20,
    stiffness: 300,
  },
});

const CircularText: React.FC<CircularTextProps> = ({
  text,
  spinDuration = 20,
  onHover = "goBonkers", // Default to "goBonkers"
  className = "",
}) => {
  const { theme } = useTheme();
  const letters = Array.from(text);
  const controls = useAnimation();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(wrapperRef, { margin: "100px 0px" });
  const rotationRef = useRef(0);
  const [isHovering, setIsHovering] = useState(false);

  useEffect(() => {
    if (!isInView) {
      controls.stop();
      return;
    }
    const currentRotation = rotationRef.current;
    // Handle animation state changes based on hover interactions
    if (isHovering) {
      switch (onHover) {
        case "slowDown":
          controls.start({
            rotate: currentRotation + 360,
            scale: 1,
            transition: getTransition(spinDuration * 2, currentRotation),
          });
          break;
        case "speedUp":
          controls.start({
            rotate: currentRotation + 360,
            scale: 1,
            transition: getTransition(spinDuration / 4, currentRotation),
          });
          break;
        case "pause":
          controls.start({
            rotate: currentRotation,
            scale: 1,
            transition: {
              rotate: { type: "spring", damping: 20, stiffness: 300 },
              scale: { type: "spring", damping: 20, stiffness: 300 },
            },
          });
          break;
        case "goBonkers":
          controls.start({
            rotate: currentRotation + 360,
            scale: 0.8,
            transition: getTransition(spinDuration / 20, currentRotation),
          });
          break;
        default:
          break;
      }
    } else {
      controls.start({
        rotate: currentRotation + 360,
        scale: 1,
        transition: getTransition(spinDuration, currentRotation),
      });
    }
  }, [isHovering, onHover, spinDuration, controls, isInView]);

  const handleHoverStart = () => {
    setIsHovering(true);
  };

  const handleHoverEnd = () => {
    setIsHovering(false);
  };

  return (
    <motion.div
      ref={wrapperRef}
      initial={{ scale: 0, rotate: 0 }} // Start small and unrotated
      animate={controls} // Use controls for animation
      transition={{ duration: 1, ease: "easeOut" }} // Customize the entry animation
      className={`mx-auto rounded-full w-[72px] h-[72px] sm:w-[116px] sm:h-[116px] md:w-[144px] md:h-[144px] ${
        theme === "light" ? "text-[#001427]" : "text-[#F5F7FA]"
      } font-inter-tight uppercase text-center cursor-pointer origin-center ${className} transition-colors duration-300`}
      onUpdate={(latest) => {
        rotationRef.current = Number(latest.rotate) || 0;
      }}
      onMouseEnter={handleHoverStart} // Trigger hover start
      onMouseLeave={handleHoverEnd} // Trigger hover end
    >
      {letters.map((letter, i) => {
        const rotation = (360 / letters.length) * i;
        const factor = Number((Math.PI / letters.length).toFixed(0));
        const x = factor * i - 5; // Move text slightly to the left
        const y = factor * i;
        const transform = `rotateZ(${rotation}deg) translate3d(${x}px, ${y}px, 0)`;

        return (
          <span
            key={i}
            className="absolute inline-block inset-0 text-[8.5px] sm:text-sm md:text-lg transition-all duration-500 ease-[cubic-bezier(0,0,0,1)]"
            style={{ transform, WebkitTransform: transform }}
          >
            {letter}
          </span>
        );
      })}
    </motion.div>
  );
};

export default CircularText;
