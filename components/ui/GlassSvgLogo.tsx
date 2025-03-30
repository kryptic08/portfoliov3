import React, { memo } from "react";
import clsx from "clsx";
import { useTheme } from "@/context/ThemeProvider";

export type AnimationType = "rotate" | "oscillate" | "bounce" | "none";

export interface GlassSvgLogoProps {
  svgPath: string;
  className?: string;
  animation?: AnimationType;
  animationDuration?: number;
  variant?: "primary" | "secondary" | "accent";
  size?: "sm" | "md" | "lg" | "xl";
  onClick?: () => void;
}

const GlassSvgLogo: React.FC<GlassSvgLogoProps> = ({
  svgPath,
  className,
  animation = "none",
  animationDuration = 3,
  variant = "primary",
  size = "md",
  onClick,
}) => {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  // Animation classes
  const animationClasses = {
    rotate: `animate-spin-slow`,
    oscillate: `animate-oscillate`,
    bounce: `animate-bounce`,
    none: "",
  };

  // Animation duration - custom style to control speed
  const durationStyle = {
    animationDuration: `${animationDuration}s`,
  };

  // Size classes
  const sizeClasses = {
    sm: "w-16 h-16",
    md: "w-24 h-24",
    lg: "w-32 h-32",
    xl: "w-48 h-48",
  };

  // Variant colors for the glass effect
  const variantColors = {
    primary: isDark
      ? { filter: "drop-shadow(0 0 10px rgba(255, 255, 255, 0.4))" }
      : { filter: "drop-shadow(0 0 10px rgba(0, 0, 0, 0.3))" },
    secondary: isDark
      ? { filter: "drop-shadow(0 0 10px rgba(100, 100, 100, 0.4))" }
      : { filter: "drop-shadow(0 0 10px rgba(100, 100, 100, 0.3))" },
    accent: isDark
      ? { filter: "drop-shadow(0 0 10px rgba(216, 180, 254, 0.5))" }
      : { filter: "drop-shadow(0 0 10px rgba(147, 51, 234, 0.5))" },
  };

  return (
    <div
      className={clsx(
        "relative inline-flex items-center justify-center",
        animation !== "none" && animationClasses[animation],
        onClick &&
          "cursor-pointer hover:scale-105 transition-transform duration-300",
        sizeClasses[size],
        className
      )}
      onClick={onClick}
      style={{
        ...variantColors[variant],
        ...(animation !== "none" ? durationStyle : {}),
      }}
    >
      {/* Create backdrop glow effect with a blurred duplicate */}
      <div className="absolute inset-0 opacity-40 blur-md">
        <img src={svgPath} alt="Logo backdrop" className={sizeClasses[size]} />
      </div>

      {/* Apply glass effect with a semi-transparent fill */}
      <div className="relative z-10 backdrop-blur-sm">
        <img
          src={svgPath}
          alt="KirbyCode Logo"
          className={clsx(
            sizeClasses[size],
            isDark ? "opacity-90" : "opacity-80"
          )}
          style={{
            filter: "contrast(1.1) saturate(1.3)",
          }}
        />
      </div>
    </div>
  );
};

export default memo(GlassSvgLogo);
