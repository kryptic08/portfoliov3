"use client";

import {
  memo,
  useCallback,
  useEffect,
  useRef,
  ReactNode,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { animate } from "motion/react";

interface GlowingButtonProps {
  title: string;
  icon?: ReactNode;
  onClick?: () => void;
  variant?: "default" | "white";
  blur?: number;
  inactiveZone?: number;
  proximity?: number;
  spread?: number;
  glow?: boolean;
  className?: string;
  disabled?: boolean;
  movementDuration?: number;
  borderWidth?: number;
  href?: string;
  alwaysGlow?: boolean;
}

const GlowingButton = memo(
  ({
    title,
    icon,
    onClick,
    variant = "default",
    blur = 0,
    inactiveZone = 0.7,
    proximity = 0,
    spread = 20,
    glow = true,
    className,
    movementDuration = 2,
    borderWidth = 1,
    disabled = false,
    href,
    alwaysGlow = true,
  }: GlowingButtonProps) => {
    const containerRef = useRef<HTMLButtonElement | HTMLAnchorElement>(null);
    const lastPosition = useRef({ x: 0, y: 0 });
    const animationFrameRef = useRef<number>(0);
    const [isHovered, setIsHovered] = useState(false);

    const handleMove = useCallback(
      (e?: MouseEvent | { x: number; y: number }) => {
        if (!containerRef.current) return;

        if (animationFrameRef.current) {
          cancelAnimationFrame(animationFrameRef.current);
        }

        animationFrameRef.current = requestAnimationFrame(() => {
          const element = containerRef.current;
          if (!element) return;

          const { left, top, width, height } = element.getBoundingClientRect();
          const mouseX = e?.x ?? lastPosition.current.x;
          const mouseY = e?.y ?? lastPosition.current.y;

          if (e) {
            lastPosition.current = { x: mouseX, y: mouseY };
          }

          const center = [left + width * 0.5, top + height * 0.5];
          const distanceFromCenter = Math.hypot(
            mouseX - center[0],
            mouseY - center[1]
          );
          const inactiveRadius = 0.5 * Math.min(width, height) * inactiveZone;

          if (distanceFromCenter < inactiveRadius) {
            element.style.setProperty("--active", "0");
            return;
          }

          const isActive =
            mouseX > left - proximity &&
            mouseX < left + width + proximity &&
            mouseY > top - proximity &&
            mouseY < top + height + proximity;

          element.style.setProperty("--active", isActive ? "1" : "0");

          if (!isActive) return;

          const currentAngle =
            parseFloat(element.style.getPropertyValue("--start")) || 0;
          const targetAngle =
            (180 * Math.atan2(mouseY - center[1], mouseX - center[0])) /
              Math.PI +
            90;

          const angleDiff = ((targetAngle - currentAngle + 180) % 360) - 180;
          const newAngle = currentAngle + angleDiff;

          animate(currentAngle, newAngle, {
            duration: movementDuration,
            ease: [0.16, 1, 0.3, 1],
            onUpdate: (value) => {
              element.style.setProperty("--start", String(value));
            },
          });
        });
      },
      [inactiveZone, proximity, movementDuration]
    );

    // Effect for automatic glow animation when alwaysGlow is true
    useEffect(() => {
      if (!alwaysGlow || disabled || !containerRef.current) return;

      let angle = 0;
      let animationId: number;

      const rotateGlow = () => {
        if (!containerRef.current) return;

        angle = (angle + 1) % 360;
        containerRef.current.style.setProperty("--start", String(angle));
        containerRef.current.style.setProperty("--active", "1");

        animationId = requestAnimationFrame(rotateGlow);
      };

      animationId = requestAnimationFrame(rotateGlow);

      return () => {
        if (animationId) {
          cancelAnimationFrame(animationId);
        }
      };
    }, [alwaysGlow, disabled]);

    // Effect for mouse-based glow when not using alwaysGlow
    useEffect(() => {
      if (disabled || alwaysGlow) return;

      const handleScroll = () => handleMove();
      const handlePointerMove = (e: PointerEvent) => handleMove(e);

      window.addEventListener("scroll", handleScroll, { passive: true });
      document.body.addEventListener("pointermove", handlePointerMove, {
        passive: true,
      });

      return () => {
        if (animationFrameRef.current) {
          cancelAnimationFrame(animationFrameRef.current);
        }
        window.removeEventListener("scroll", handleScroll);
        document.body.removeEventListener("pointermove", handlePointerMove);
      };
    }, [handleMove, disabled, alwaysGlow]);

    const buttonClasses = cn(
      "relative px-6 py-3 rounded-xl font-medium text-white transition-all duration-300",
      "flex items-center justify-center gap-2",
      "hover:scale-105 active:scale-95",
      "border border-white/20",
      disabled && "opacity-50 cursor-not-allowed",
      className
    );

    const glowStyles = {
      "--blur": `${blur}px`,
      "--spread": spread,
      "--start": "0",
      "--active": alwaysGlow ? "1" : "0",
      "--glowingeffect-border-width": `${borderWidth}px`,
      "--repeating-conic-gradient-times": "5",
      "--gradient":
        variant === "white"
          ? `repeating-conic-gradient(
              from 236.84deg at 50% 50%,
              var(--black),
              var(--black) calc(25% / var(--repeating-conic-gradient-times))
            )`
          : `radial-gradient(circle, #0ea5e9 20%, #0ea5e900 30%),
            radial-gradient(circle at 40% 40%, #22c55e 15%, #22c55e00 25%),
            radial-gradient(circle at 60% 60%, #3b82f6 20%, #3b82f600 30%), 
            radial-gradient(circle at 40% 60%, #10b981 20%, #10b98100 30%),
            repeating-conic-gradient(
              from 236.84deg at 50% 50%,
              #0ea5e9 0%,
              #22c55e calc(25% / var(--repeating-conic-gradient-times)),
              #3b82f6 calc(50% / var(--repeating-conic-gradient-times)), 
              #10b981 calc(75% / var(--repeating-conic-gradient-times)),
              #0ea5e9 calc(100% / var(--repeating-conic-gradient-times))
            )`,
    } as React.CSSProperties;

    const ButtonElement = href ? "a" : "button";

    return (
      <ButtonElement
        ref={containerRef as any}
        style={glowStyles}
        className={buttonClasses}
        onClick={onClick}
        disabled={disabled}
        href={href}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <div
          className={cn(
            "pointer-events-none absolute inset-0 rounded-[inherit] opacity-100 transition-opacity",
            !glow && "opacity-0",
            blur > 0 && "blur-[var(--blur)]"
          )}
        >
          <div
            className={cn(
              "glow",
              "rounded-[inherit]",
              'after:content-[""] after:rounded-[inherit] after:absolute after:inset-[calc(-1*var(--glowingeffect-border-width))]',
              "after:[border:var(--glowingeffect-border-width)_solid_transparent]",
              "after:[background:var(--gradient)] after:[background-attachment:fixed]",
              "after:opacity-[var(--active)] after:transition-opacity after:duration-500",
              "after:[mask-clip:padding-box,border-box]",
              "after:[mask-composite:intersect]",
              "after:[mask-image:linear-gradient(#0000,#0000),conic-gradient(from_calc((var(--start)-var(--spread)*1.5)*1deg),#00000000_0deg,#fff,#00000000_calc(var(--spread)*3deg))]"
            )}
          />
        </div>
        <span className="z-10 flex items-center gap-2">
          {icon && (
            <span className="icon-container flex items-center justify-center w-5 h-5">
              {icon}
            </span>
          )}
          {title}
        </span>
      </ButtonElement>
    );
  }
);

GlowingButton.displayName = "GlowingButton";

export { GlowingButton };
