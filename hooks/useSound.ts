"use client";
import { useState, useEffect, useCallback } from "react";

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

// ---------------------
// Module-scoped manager
// ---------------------
const audioManager = {
  isEnabled: true,
  ambientPlaying: false,
  sounds: {} as SoundMap,
  ambient: null as HTMLAudioElement | null,
  isInitialized: false,
  wasAmbientPlayingBeforeDisable: false,
  subscribers: new Set<() => void>(),
};

const notify = () => {
  audioManager.subscribers.forEach((cb) => {
    try {
      cb();
    } catch {}
  });
};

const checkAudioFile = async (url: string): Promise<boolean> => {
  try {
    const response = await fetch(url, { method: "HEAD" });
    return (
      response.ok &&
      (response.headers.get("content-type")?.includes("audio") ||
        // Some hosts may not set content-type correctly on HEAD
        true)
    );
  } catch {
    return false;
  }
};

const initializeAudio = async () => {
  if (typeof window === "undefined" || audioManager.isInitialized) return;
  audioManager.isInitialized = true;

  // Load SFX
  const soundsToLoad: Record<string, SoundConfig> = {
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

  for (const [name, config] of Object.entries(soundsToLoad)) {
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
            // audio.load(); // Not awaited; load() is synchronous trigger
            audioManager.sounds[name] = { audio, config };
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

  // Load Ambient
  const ambientNames = ["Ambient-Space", "ambient"];
  for (const ambientName of ambientNames) {
    let loaded = false;
    for (const format of audioFormats) {
      const ambientPath = `/Sounds/${ambientName}.${format}`;
      if (await checkAudioFile(ambientPath)) {
        try {
          const ambientAudio = new Audio(ambientPath);
          ambientAudio.volume = 0.25;
          ambientAudio.loop = true;
          ambientAudio.preload = "auto";
          // ambientAudio.load();
          audioManager.ambient = ambientAudio;

          // Try autoplay; if blocked, wait for user interaction
          try {
            await ambientAudio.play();
            audioManager.ambientPlaying = true;
            audioManager.wasAmbientPlayingBeforeDisable = true;
            notify();
          } catch {
            const handleInteraction = async () => {
              try {
                // Read current flag at interaction time (no stale closure)
                if (audioManager.ambient && audioManager.isEnabled) {
                  await audioManager.ambient.play();
                  audioManager.ambientPlaying = true;
                  audioManager.wasAmbientPlayingBeforeDisable = true;
                  notify();
                }
              } catch {}
              document.removeEventListener("click", handleInteraction);
              document.removeEventListener("keydown", handleInteraction);
            };
            document.addEventListener("click", handleInteraction, { once: true });
            document.addEventListener("keydown", handleInteraction, { once: true });
          }

          loaded = true;
          break;
        } catch {
          continue;
        }
      }
    }
    if (loaded) break;
  }
};

const playInternal = (soundName: string) => {
  if (!audioManager.isEnabled) return;
  const entry = audioManager.sounds[soundName];
  if (!entry) return;

  try {
    entry.audio.currentTime = 0;
    entry.audio.play().catch(() => {});
  } catch {}
};

const toggleSoundInternal = () => {
  audioManager.isEnabled = !audioManager.isEnabled;

  if (!audioManager.isEnabled) {
    // Disable: pause ambient and all SFX
    if (audioManager.ambient) {
      audioManager.wasAmbientPlayingBeforeDisable = !audioManager.ambient.paused;
      audioManager.ambient.pause();
      audioManager.ambientPlaying = false;
    }
    Object.values(audioManager.sounds).forEach(({ audio }) => {
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {}
    });
  } else {
    // Enable: resume ambient only if it was playing before disable
    if (audioManager.ambient && audioManager.wasAmbientPlayingBeforeDisable) {
      audioManager.ambient
        .play()
        .then(() => {
          audioManager.ambientPlaying = true;
          notify();
        })
        .catch(() => {
          audioManager.ambientPlaying = false;
          notify();
        });
    }
  }

  notify();
};

// ---------------------
// React hook facade
// ---------------------
export function useSound() {
  useEffect(() => {
    initializeAudio();
  }, []);

  const [snapshot, setSnapshot] = useState({
    isEnabled: audioManager.isEnabled,
    ambientPlaying: audioManager.ambientPlaying,
  });

  useEffect(() => {
    const sub = () =>
      setSnapshot({
        isEnabled: audioManager.isEnabled,
        ambientPlaying: audioManager.ambientPlaying,
      });
    audioManager.subscribers.add(sub);
    return () => {
      audioManager.subscribers.delete(sub);
    };
  }, []);

  const play = useCallback((name: string) => playInternal(name), []);
  const toggleSound = useCallback(() => toggleSoundInternal(), []);

  return {
    isEnabled: snapshot.isEnabled,
    ambientPlaying: snapshot.ambientPlaying,
    play,
    toggleSound,
  };
}