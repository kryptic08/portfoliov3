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

const KNOWN_SFX_FILES: Record<string, { path: string; config: SoundConfig }> = {
  "button-click": { path: "/Sounds/Button-click.mp3", config: { volume: 0.3, preload: false } },
  "modal-open": { path: "/Sounds/Open-Modal.mp3", config: { volume: 0.2, preload: false } },
  "modal-close": { path: "/Sounds/Open-Modal.mp3", config: { volume: 0.2, preload: false } },
};

const AMBIENT_PATH = "/Sounds/Ambient-Space.mp3";

const initializeAudio = () => {
  if (typeof window === "undefined" || audioManager.isInitialized) return;
  audioManager.isInitialized = true;

  for (const [name, { path, config }] of Object.entries(KNOWN_SFX_FILES)) {
    try {
      const audio = new Audio(path);
      audio.volume = config.volume ?? 0.5;
      audio.preload = "none";
      audioManager.sounds[name] = { audio, config };
    } catch {
      continue;
    }
  }

  try {
    const ambientAudio = new Audio(AMBIENT_PATH);
    ambientAudio.volume = 0.25;
    ambientAudio.loop = true;
    ambientAudio.preload = "none";
    audioManager.ambient = ambientAudio;

    const handleInteraction = async () => {
      try {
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
    document.addEventListener("click", handleInteraction, { once: true, passive: true });
    document.addEventListener("keydown", handleInteraction, { once: true, passive: true });
  } catch {}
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