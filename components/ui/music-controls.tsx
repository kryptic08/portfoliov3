"use client";
import { motion } from "framer-motion";
import { Volume2, VolumeX } from "lucide-react";
import { useSound } from "@/hooks/useSound";
import { cn } from "@/lib/utils";

interface MusicControlsProps {
  className?: string;
  minimal?: boolean;
}

export function MusicControls({ className = "", minimal = false }: MusicControlsProps) {
  const { isEnabled, toggleSound, play } = useSound();

  const handleToggle = () => {
    play("button-click");
    toggleSound();
  };

  return (
    <motion.button
      onClick={handleToggle}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.95 }}
      className={cn(
        "relative flex items-center justify-center w-8 h-8 rounded-full transition-all duration-300",
        minimal ? "bg-white/5 hover:bg-white/10" : "bg-black/20 hover:bg-black/40 border border-white/10",
        className
      )}
      aria-label={isEnabled ? "Mute all audio" : "Enable all audio"}
    >
      <div className={cn(
        "transition-colors duration-300",
        isEnabled ? "text-emerald-400" : "text-white/40"
      )}>
        {isEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
      </div>
    </motion.button>
  );
};

