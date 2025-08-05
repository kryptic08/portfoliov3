"use client";
import { useState, useEffect, useRef, useCallback } from "react";

interface SoundConfig {
  volume?: number;
  loop?: boolean;
  preload?: boolean;
}

interface SoundMap {
  [key: string]: {
    audio: HTMLAudioElement;
    config: SoundConfig;
  };
}

export function useSound() {
  const [isEnabled, setIsEnabled] = useState(true); // Audio enabled by default
  const [ambientPlaying, setAmbientPlaying] = useState(false);
  const soundsRef = useRef<SoundMap>({});
  const ambientRef = useRef<HTMLAudioElement | null>(null);
  const isInitialized = useRef(false);

  // Check if audio file exists
  const checkAudioFile = async (url: string): Promise<boolean> => {
    try {
      const response = await fetch(url, { method: "HEAD" });
      return response.ok && response.headers.get("content-type")?.includes("audio");
    } catch {
      return false;
    }
  };

  // Initialize audio
  useEffect(() => {
    if (typeof window === "undefined" || isInitialized.current) return;

    const initializeAudio = async () => {
      isInitialized.current = true;

      // Load sound effects
      const sounds = {
        "button-click": { volume: 0.3, preload: true },
        "modal-open": { volume: 0.2, preload: true },
        "modal-close": { volume: 0.2, preload: true },
      };

      const soundFileMap: { [key: string]: string[] } = {
        "button-click": ["Button-click", "button-click"],
        "modal-open": ["Open-Modal", "Open-Modal(1)", "modal-open"],
        "modal-close": ["Open-Modal", "Open-Modal(1)", "modal-close"],
      };

      const audioFormats = ["mp3", "wav", "ogg"];

      for (const [name, config] of Object.entries(sounds)) {
        const possibleNames = soundFileMap[name] || [name];
        let audioLoaded = false;

        for (const soundName of possibleNames) {
          for (const format of audioFormats) {
            const audioPath = `/Sounds/${soundName}.${format}`;
            if (await checkAudioFile(audioPath)) {
              try {
                const audio = new Audio(audioPath);
                audio.volume = config.volume ?? 0.5;
                audio.preload = config.preload ? "auto" : "none";
                await audio.load();
                soundsRef.current[name] = { audio, config };
                audioLoaded = true;
                break;
              } catch {
                continue;
              }
            }
          }
          if (audioLoaded) break;
        }
      }

      // Load ambient music
      const ambientNames = ["Ambient-Space", "ambient"];
      let ambientLoaded = false;

      for (const ambientName of ambientNames) {
        for (const format of audioFormats) {
          const ambientPath = `/Sounds/${ambientName}.${format}`;
          if (await checkAudioFile(ambientPath)) {
            try {
              const ambientAudio = new Audio(ambientPath);
              ambientAudio.volume = 0.25;
              ambientAudio.loop = true;
              ambientAudio.preload = "auto";
              await ambientAudio.load();
              ambientRef.current = ambientAudio;
              ambientLoaded = true;

              // Start ambient music automatically
              try {
                await ambientAudio.play();
                setAmbientPlaying(true);
              } catch (error) {
                // Handle autoplay restriction
                const handleInteraction = async () => {
                  try {
                    if (ambientRef.current && isEnabled) {
                      await ambientRef.current.play();
                      setAmbientPlaying(true);
                    }
                  } catch {
                    // Silent error handling
                  }
                  document.removeEventListener("click", handleInteraction);
                  document.removeEventListener("keydown", handleInteraction);
                };
                document.addEventListener("click", handleInteraction, { once: true });
                document.addEventListener("keydown", handleInteraction, { once: true });
              }
              break;
            } catch {
              continue;
            }
          }
        }
        if (ambientLoaded) break;
      }
    };

    initializeAudio();
  }, []);

  // Play sound effect
  const play = useCallback(
    (soundName: string) => {
      if (!isEnabled || !soundsRef.current[soundName]) return;

      const { audio } = soundsRef.current[soundName];
      try {
        audio.currentTime = 0;
        audio.play().catch(() => {});
      } catch {
        // Silent error handling
      }
    },
    [isEnabled]
  );

  // Toggle all audio
  const toggleSound = useCallback(() => {
    const newState = !isEnabled;
    setIsEnabled(newState);

    if (ambientRef.current) {
      if (newState) {
        // Resume ambient music
        ambientRef.current.play().then(() => {
          setAmbientPlaying(true);
        }).catch(() => {});
      } else {
        // Pause ambient music
        ambientRef.current.pause();
        setAmbientPlaying(false);
      }
    }
  }, [isEnabled]);

  // Cleanup
  useEffect(() => {
    return () => {
      Object.values(soundsRef.current).forEach(({ audio }) => {
        audio.pause();
        audio.src = "";
      });
      if (ambientRef.current) {
        ambientRef.current.pause();
        ambientRef.current.src = "";
      }
    };
  }, []);

  return {
    isEnabled,
    ambientPlaying,
    play,
    toggleSound,
  };
}