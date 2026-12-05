// useMusicPlayer Hook
// Manages music player state, playback controls, queue, and persistence

import { useState, useEffect, useCallback, useRef } from "react";
import type { MusicTrack, MusicPlayerState } from "../types/dj";
import {
  getStoredQueue,
  saveQueue,
  getStoredHistory,
  saveHistory,
  getStoredFavorites,
  saveFavorites,
  getStoredRecentlyPlayed,
  saveRecentlyPlayed,
  getSettings,
  saveSettings,
  getNextTrackIndex,
  getPreviousTrackIndex,
  shuffleArray,
} from "../services/musicService";

const STORAGE_KEY = "indore_legends_dj_player_state";

export function useMusicPlayer(allTracks: MusicTrack[]) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [state, setState] = useState<MusicPlayerState>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    const defaults: MusicPlayerState = {
      currentTrack: null,
      isPlaying: false,
      currentTime: 0,
      duration: 0,
      volume: 0.8,
      isMuted: false,
      shuffle: false,
      repeat: "off",
      queue: [],
      queueIndex: -1,
      isLoading: false,
      error: null,
    };
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return { ...defaults, ...parsed, currentTrack: null };
      } catch {
        return defaults;
      }
    }
    return defaults;
  });

  const [history, setHistory] = useState<MusicTrack[]>(() => getStoredHistory());
  const [favorites, setFavorites] = useState<string[]>(() => getStoredFavorites());
  const [recentlyPlayed, setRecentlyPlayed] = useState<string[]>(() => getStoredRecentlyPlayed());
  const [settings, setSettings] = useState(() => getSettings());

  const saveStateRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (saveStateRef.current) clearTimeout(saveStateRef.current);
    saveStateRef.current = setTimeout(() => {
      const { currentTrack, queue, queueIndex, ...persistable } = state;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(persistable));
    }, 300);
  }, [state]);

  useEffect(() => {
    audioRef.current = new Audio();
    const audio = audioRef.current;
    audio.crossOrigin = "anonymous";
    audio.preload = "metadata";

    const handleTimeUpdate = () => {
      setState((s) => ({ ...s, currentTime: audio.currentTime }));
    };

    const handleLoadedMetadata = () => {
      setState((s) => ({ ...s, duration: audio.duration, isLoading: false }));
    };

    const handleEnded = () => {
      handleTrackEnd();
    };

    const handleError = () => {
      setState((s) => ({ ...s, error: audio.error?.message || "Playback error", isLoading: false }));
    };

    const handlePlay = () => setState((s) => ({ ...s, isPlaying: true }));
    const handlePause = () => setState((s) => ({ ...s, isPlaying: false }));
    const handleWaiting = () => setState((s) => ({ ...s, isLoading: true }));
    const handleCanPlay = () => setState((s) => ({ ...s, isLoading: false }));

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("error", handleError);
    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("waiting", handleWaiting);
    audio.addEventListener("canplay", handleCanPlay);

    return () => {
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("error", handleError);
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("waiting", handleWaiting);
      audio.removeEventListener("canplay", handleCanPlay);
      audio.pause();
      audio.src = "";
    };
  }, []);

  const loadTrack = useCallback(
    (track: MusicTrack, playImmediately = true) => {
      const audio = audioRef.current;
      if (!audio) return;

      setState((s) => ({ ...s, isLoading: true, error: null, currentTrack: track }));

      audio.src = track.downloadUrl || "";
      audio.volume = state.isMuted ? 0 : state.volume;

      if (playImmediately) {
        audio.play().catch((err) => {
          setState((s) => ({ ...s, error: err.message, isLoading: false }));
        });
      }
    },
    [state.volume, state.isMuted]
  );

  const playTrack = useCallback(
    (track: MusicTrack, queueTracks?: MusicTrack[], startIndex = 0) => {
      const queue = queueTracks || (state.currentTrack ? [state.currentTrack] : []);
      const index = queue.findIndex((t) => t.id === track.id) >= 0
        ? queue.findIndex((t) => t.id === track.id)
        : startIndex;

      setState((s) => ({
        ...s,
        queue: queue.length > 0 ? queue : [track],
        queueIndex: index,
      }));

      loadTrack(track, true);

      setHistory((h) => {
        const updated = addToHistory(h, track);
        saveHistory(updated);
        return updated;
      });

      setRecentlyPlayed((r) => {
        const updated = addToRecentlyPlayed(r, track.id);
        saveRecentlyPlayed(updated);
        return updated;
      });
    },
    [state.currentTrack, loadTrack]
  );

  const handleTrackEnd = useCallback(() => {
    const { queue, queueIndex, repeat, shuffle } = state;
    if (queue.length === 0) {
      setState((s) => ({ ...s, isPlaying: false }));
      return;
    }

    const nextIndex = getNextTrackIndex(queueIndex, queue.length, repeat, shuffle);
    if (nextIndex === null) {
      setState((s) => ({ ...s, isPlaying: false, currentTime: 0 }));
      return;
    }

    const nextTrack = queue[nextIndex];
    loadTrack(nextTrack, true);
    setState((s) => ({ ...s, queueIndex: nextIndex }));
  }, [state.queue, state.queueIndex, state.repeat, state.shuffle, loadTrack]);

  const play = useCallback(() => {
    audioRef.current?.play().catch(() => {});
  }, []);

  const pause = useCallback(() => {
    audioRef.current?.pause();
  }, []);

  const togglePlay = useCallback(() => {
    if (state.isPlaying) pause();
    else play();
  }, [state.isPlaying, play, pause]);

  const seek = useCallback((time: number) => {
    const audio = audioRef.current;
    if (audio) {
      audio.currentTime = Math.max(0, Math.min(time, audio.duration || time));
      setState((s) => ({ ...s, currentTime: audio.currentTime }));
    }
  }, []);

  const setVolume = useCallback((volume: number) => {
    const audio = audioRef.current;
    const clamped = Math.max(0, Math.min(1, volume));
    if (audio) audio.volume = clamped;
    setState((s) => ({ ...s, volume: clamped, isMuted: clamped === 0 }));
  }, []);

  const toggleMute = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.muted = !audio.muted;
      setState((s) => ({ ...s, isMuted: audio.muted }));
    }
  }, []);

  const toggleShuffle = useCallback(() => {
    setState((s) => ({ ...s, shuffle: !s.shuffle }));
  }, []);

  const cycleRepeat = useCallback(() => {
    setState((s) => {
      const modes: ("off" | "one" | "all")[] = ["off", "one", "all"];
      const currentIndex = modes.indexOf(s.repeat);
      return { ...s, repeat: modes[(currentIndex + 1) % 3] };
    });
  }, []);

  const nextTrack = useCallback(() => {
    const { queue, queueIndex, repeat, shuffle } = state;
    if (queue.length === 0) return;

    const nextIndex = getNextTrackIndex(queueIndex, queue.length, repeat, shuffle);
    if (nextIndex !== null) {
      const nextTrack = queue[nextIndex];
      loadTrack(nextTrack, true);
      setState((s) => ({ ...s, queueIndex: nextIndex }));
    }
  }, [state.queue, state.queueIndex, state.repeat, state.shuffle, loadTrack]);

  const previousTrack = useCallback(() => {
    const { queue, queueIndex, shuffle } = state;
    if (queue.length === 0) return;

    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      return;
    }

    const prevIndex = getPreviousTrackIndex(queueIndex, queue.length, shuffle);
    if (prevIndex !== null) {
      const prevTrack = queue[prevIndex];
      loadTrack(prevTrack, true);
      setState((s) => ({ ...s, queueIndex: prevIndex }));
    }
  }, [state.queue, state.queueIndex, state.shuffle, loadTrack]);

  const setQueue = useCallback(
    (tracks: MusicTrack[], startIndex = 0) => {
      if (tracks.length === 0) return;
      const trackIds = tracks.map((t) => t.id);
      saveQueue(trackIds);
      setState((s) => ({ ...s, queue: tracks, queueIndex: startIndex }));
      loadTrack(tracks[startIndex], true);
    },
    [loadTrack]
  );

  const addToQueueFn = useCallback(
    (track: MusicTrack) => {
      setState((s) => {
        const newQueue = [...s.queue, track];
        saveQueue(newQueue.map((t) => t.id));
        return { ...s, queue: newQueue };
      });
    },
    []
  );

  const removeFromQueueFn = useCallback((index: number) => {
    setState((s) => {
      if (index < 0 || index >= s.queue.length) return s;
      const newQueue = s.queue.filter((_, i) => i !== index);
      saveQueue(newQueue.map((t) => t.id));
      let newIndex = s.queueIndex;
      if (index < s.queueIndex) newIndex = s.queueIndex - 1;
      else if (index === s.queueIndex) newIndex = Math.min(s.queueIndex, newQueue.length - 1);
      return { ...s, queue: newQueue, queueIndex: newQueue.length > 0 ? newIndex : -1 };
    });
  }, []);

  const reorderQueueFn = useCallback((fromIndex: number, toIndex: number) => {
    setState((s) => {
      const newQueue = [...s.queue];
      const [removed] = newQueue.splice(fromIndex, 1);
      newQueue.splice(toIndex, 0, removed);
      saveQueue(newQueue.map((t) => t.id));
      let newIndex = s.queueIndex;
      if (fromIndex === s.queueIndex) newIndex = toIndex;
      else if (fromIndex < s.queueIndex && toIndex >= s.queueIndex) newIndex = s.queueIndex - 1;
      else if (fromIndex > s.queueIndex && toIndex <= s.queueIndex) newIndex = s.queueIndex + 1;
      return { ...s, queue: newQueue, queueIndex: newIndex };
    });
  }, []);

  const clearQueueFn = useCallback(() => {
    clearQueue();
    setState((s) => ({ ...s, queue: [], queueIndex: -1 }));
  }, []);

  const toggleFavorite = useCallback((trackId: string) => {
    setFavorites((f) => {
      const updated = toggleFavorite(f, trackId);
      saveFavorites(updated);
      return updated;
    });
  }, []);

  const isTrackFavorite = useCallback(
    (trackId: string) => favorites.includes(trackId),
    [favorites]
  );

  const updateSettings = useCallback((newSettings: Partial<typeof settings>) => {
    setSettings((s) => {
      const updated = { ...s, ...newSettings };
      saveSettings(updated);
      return updated;
    });
  }, []);

  const getQueueTracks = useCallback((): MusicTrack[] => state.queue, [state.queue]);
  const getCurrentTrack = useCallback((): MusicTrack | null => state.currentTrack, [state.currentTrack]);

  return {
    // State
    ...state,
    history,
    favorites,
    recentlyPlayed,
    settings,

    // Actions
    playTrack,
    play,
    pause,
    togglePlay,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    nextTrack,
    previousTrack,
    setQueue,
    addToQueue: addToQueueFn,
    removeFromQueue: removeFromQueueFn,
    reorderQueue: reorderQueueFn,
    clearQueue: clearQueueFn,
    toggleFavorite,
    isTrackFavorite,
    updateSettings,
    getQueueTracks,
    getCurrentTrack,

    // Audio ref for advanced control
    audioRef,
  };
}

// Import functions from musicService
import {
  addToHistory,
  addToRecentlyPlayed,
  toggleFavorite,
  clearQueue,
} from "../services/musicService";