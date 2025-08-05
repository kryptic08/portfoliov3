"use client";
import { motion } from "framer-motion";
import { Volume2, VolumeX } from "lucide-react";
import { useSound } from "@/hooks/useSound";
import GlassSurface from "./glass-surface";

interface MusicControlsProps {
  className?: string;
}

export const MusicControls = ({ className = "" }: MusicControlsProps) => {
  const { isEnabled, toggleSound, play } = useSound();

  const handleToggle = () => {
    play("button-click"); // Play button-click sound before toggling
    toggleSound();
  };

  return (
    <motion.div
      className={`relative ${className}`}
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay: 0.2, duration: 0.5, type: "spring" }}
    >
      <GlassSurface
        width={80}
        height={80}
        borderRadius={80}
        className="transition-all duration-300 ease-out hover:shadow-lg"
      >
        <motion.button
          onClick={handleToggle}
          className="flex items-center justify-center w-full h-full rounded-full hover:bg-white/10 transition-colors duration-300 text-gray-900 dark:text-white focus:outline-none"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
          aria-label={isEnabled ? "Mute all audio" : "Enable all audio"}
          title={isEnabled ? "Mute all audio" : "Enable all audio"}
        >
          {isEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </motion.button>
      </GlassSurface>
    </motion.div>
  );
};
