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
  const [isEnabled, setIsEnabled] = useState(true); // Default to enabled
  const [ambientPlaying, setAmbientPlaying] = useState(false);
  const soundsRef = useRef<SoundMap>({});
  const ambientRef = useRef<HTMLAudioElement | null>(null);
  const isInitialized = useRef(false);
  const [audioSupported, setAudioSupported] = useState(true);

  // Check if audio files exist
  const checkAudioFile = async (url: string): Promise<boolean> => {
    try {
      const response = await fetch(url, { method: 'HEAD' });
      return response.ok;
    } catch (error) {
      return false;
    }
  };

  // Initialize sounds
  useEffect(() => {
    if (typeof window === "undefined" || isInitialized.current) return;

    const initializeAudio = async () => {
      // Load saved preferences - default to enabled if not set
      const savedEnabled = localStorage.getItem("soundEnabled");
      const shouldEnable = savedEnabled !== null ? JSON.parse(savedEnabled) : true;
      setIsEnabled(shouldEnable);

      // Check if we have audio support
      try {
        const testAudio = new Audio();
        if (!testAudio.canPlayType) {
          setAudioSupported(false);
          return;
        }
      } catch (error) {
        setAudioSupported(false);
        return;
      }

      // Initialize UI sounds with fallback
      const sounds = {
        "button-click": { volume: 0.3, preload: true },
        "modal-open": { volume: 0.2, preload: true },
        "modal-close": { volume: 0.2, preload: true },
      };

      // Sound file mappings to match actual files in /public/Sounds/
      const soundFileMap: { [key: string]: string[] } = {
        "button-click": ["Button-click", "button-click"],
        "modal-open": ["Open-Modal", "Open-Modal(1)", "modal-open"], 
        "modal-close": ["Open-Modal", "Open-Modal(1)", "modal-close"],
      };

      // Try multiple audio formats
      const audioFormats = ['mp3', 'wav', 'ogg'];
      
      for (const [name, config] of Object.entries(sounds)) {
        let audioLoaded = false;
        const possibleNames = soundFileMap[name] || [name];
        
        for (const soundName of possibleNames) {
          for (const format of audioFormats) {
            const audioPath = `/Sounds/${soundName}.${format}`;
            const exists = await checkAudioFile(audioPath);
            
            if (exists) {
              try {
                const audio = new Audio(audioPath);
                audio.volume = config.volume || 0.5;
                audio.preload = config.preload ? "auto" : "none";
                
                // Test if audio can be loaded
                await new Promise((resolve, reject) => {
                  audio.addEventListener('canplaythrough', resolve, { once: true });
                  audio.addEventListener('error', reject, { once: true });
                  audio.load();
                });
                
                soundsRef.current[name] = { audio, config };
                audioLoaded = true;
                break;
              } catch (error) {
                // Silently continue to next format/name
              }
            }
          }
          if (audioLoaded) break;
        }
        
        if (!audioLoaded) {
          // Silently skip if sound not found
        }
      }

      // Initialize ambient music with fallback
      let ambientLoaded = false;
      const ambientNames = ["Ambient-Space", "ambient"];
      
      for (const ambientName of ambientNames) {
        for (const format of audioFormats) {
          const ambientPath = `/Sounds/${ambientName}.${format}`;
          const exists = await checkAudioFile(ambientPath);
          
          if (exists) {
            try {
              const ambientAudio = new Audio(ambientPath);
              ambientAudio.volume = 0.25; // Increased volume from 0.15 to 0.25
              ambientAudio.loop = true;
              ambientAudio.preload = "auto";
              
              // Test if ambient audio can be loaded
              await new Promise((resolve, reject) => {
                ambientAudio.addEventListener('canplaythrough', resolve, { once: true });
                ambientAudio.addEventListener('error', reject, { once: true });
                ambientAudio.load();
              });
              
              ambientRef.current = ambientAudio;
              ambientLoaded = true;

              // Auto-start ambient music if sounds are enabled
              if (shouldEnable) {
                setTimeout(() => {
                  startAmbientMusic();
                }, 2000); // Increased delay for better loading
              }
              break;
            } catch (error) {
              // Silently continue to next format/name
            }
          }
        }
        if (ambientLoaded) break;
      }
      
      if (!ambientLoaded) {
        // Silently skip if ambient music not found
      }

      isInitialized.current = true;
    };

    initializeAudio();
  }, []);

  // Start ambient music
  const startAmbientMusic = useCallback(async () => {
    if (!audioSupported || !ambientRef.current || ambientPlaying || !isEnabled) return;

    try {
      // Check if the audio source is valid
      if (!ambientRef.current.src || ambientRef.current.error) {
        return;
      }

      await ambientRef.current.play();
      setAmbientPlaying(true);
    } catch (error) {
      // Only set up user interaction listeners if it's an autoplay issue
      if (error instanceof Error && error.name === 'NotAllowedError') {
        const handleUserInteraction = async () => {
          try {
            if (ambientRef.current && !ambientPlaying && isEnabled) {
              await ambientRef.current.play();
              setAmbientPlaying(true);
            }
          } catch (e) {
            // Silently handle error
          }
          document.removeEventListener("click", handleUserInteraction);
          document.removeEventListener("keydown", handleUserInteraction);
        };

        document.addEventListener("click", handleUserInteraction, { once: true });
        document.addEventListener("keydown", handleUserInteraction, { once: true });
      }
    }
  }, [ambientPlaying, isEnabled, audioSupported]);

  // Stop ambient music
  const stopAmbientMusic = useCallback(() => {
    if (!ambientRef.current || !ambientPlaying) return;

    try {
      ambientRef.current.pause();
      ambientRef.current.currentTime = 0;
      setAmbientPlaying(false);
    } catch (error) {
      // Silently handle error
    }
  }, [ambientPlaying]);

  // Play sound effect
  const play = useCallback((soundName: string) => {
    if (!audioSupported || !isEnabled || !soundsRef.current[soundName]) {
      return;
    }

    try {
      const { audio } = soundsRef.current[soundName];
      if (audio.error) {
        return;
      }
      
      audio.currentTime = 0; // Reset to beginning
      audio.play().catch(() => {
        // Silently handle play errors
      });
    } catch (error) {
      // Silently handle errors
    }
  }, [isEnabled, audioSupported]);

  // Toggle sound effects and ambient music together
  const toggleSound = useCallback(() => {
    const newState = !isEnabled;
    setIsEnabled(newState);
    localStorage.setItem("soundEnabled", JSON.stringify(newState));
    
    if (newState && audioSupported) {
      // If enabling sounds, start ambient music
      setTimeout(() => {
        startAmbientMusic();
      }, 100);
    } else {
      // If disabling sounds, stop ambient music
      stopAmbientMusic();
    }
  }, [isEnabled, stopAmbientMusic, startAmbientMusic, audioSupported]);

  // Toggle ambient music specifically (kept for compatibility)
  const toggleAmbient = useCallback(() => {
    if (!audioSupported || !isEnabled) return; // Can't play ambient if sounds are disabled

    if (ambientPlaying) {
      stopAmbientMusic();
    } else {
      startAmbientMusic();
    }
  }, [isEnabled, ambientPlaying, stopAmbientMusic, startAmbientMusic, audioSupported]);

  // Save preferences
  useEffect(() => {
    if (isInitialized.current) {
      localStorage.setItem("soundEnabled", JSON.stringify(isEnabled));
    }
  }, [isEnabled]);

  // Cleanup
  useEffect(() => {
    return () => {
      // Cleanup sounds
      Object.values(soundsRef.current).forEach(({ audio }) => {
        audio.pause();
        audio.src = "";
      });

      // Cleanup ambient music
      if (ambientRef.current) {
        ambientRef.current.pause();
        ambientRef.current.src = "";
      }
    };
  }, []);

  return {
    isEnabled: isEnabled && audioSupported,
    ambientPlaying,
    play,
    toggleSound,
    toggleAmbient,
  };
}