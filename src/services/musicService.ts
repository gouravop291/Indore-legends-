// Music Service
// Handles playlist management, queue, history, favorites, and local storage persistence

import type { MusicTrack, Playlist } from "../types/dj";

const PLAYLISTS_STORAGE_KEY = "indore_legends_dj_playlists";
const QUEUE_STORAGE_KEY = "indore_legends_dj_queue";
const HISTORY_STORAGE_KEY = "indore_legends_dj_history";
const FAVORITES_STORAGE_KEY = "indore_legends_dj_favorites";
const RECENTLY_PLAYED_KEY = "indore_legends_dj_recent";
const SETTINGS_STORAGE_KEY = "indore_legends_dj_settings";

export interface DJSettings {
  shuffle: boolean;
  repeat: "off" | "one" | "all";
  volume: number;
  crossfade: boolean;
  crossfadeDuration: number;
  autoPlay: boolean;
  showNotifications: boolean;
}

const DEFAULT_SETTINGS: DJSettings = {
  shuffle: false,
  repeat: "off",
  volume: 0.8,
  crossfade: false,
  crossfadeDuration: 5,
  autoPlay: true,
  showNotifications: true,
};

export function getStoredPlaylists(): Playlist[] {
  try {
    const stored = localStorage.getItem(PLAYLISTS_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

export function savePlaylists(playlists: Playlist[]): void {
  localStorage.setItem(PLAYLISTS_STORAGE_KEY, JSON.stringify(playlists));
}

export function createPlaylist(
  name: string,
  description: string,
  createdBy: string,
  trackIds: string[] = []
): Playlist {
  const now = Date.now();
  return {
    id: "playlist_" + now + "_" + Math.random().toString(36).slice(2, 9),
    name,
    description,
    trackIds,
    createdAt: now,
    updatedAt: now,
    createdBy,
    isPublic: false,
    playCount: 0,
  };
}

export function updatePlaylist(
  playlists: Playlist[],
  playlistId: string,
  updates: Partial<Playlist>
): Playlist[] {
  return playlists.map((p) =>
    p.id === playlistId ? { ...p, ...updates, updatedAt: Date.now() } : p
  );
}

export function deletePlaylist(playlists: Playlist[], playlistId: string): Playlist[] {
  return playlists.filter((p) => p.id !== playlistId);
}

export function addTracksToPlaylist(
  playlists: Playlist[],
  playlistId: string,
  trackIds: string[]
): Playlist[] {
  return playlists.map((p) => {
    if (p.id !== playlistId) return p;
    const existingIds = new Set(p.trackIds);
    const newTrackIds = trackIds.filter((id) => !existingIds.has(id));
    return {
      ...p,
      trackIds: [...p.trackIds, ...newTrackIds],
      updatedAt: Date.now(),
    };
  });
}

export function removeTrackFromPlaylist(
  playlists: Playlist[],
  playlistId: string,
  trackId: string
): Playlist[] {
  return playlists.map((p) =>
    p.id === playlistId
      ? { ...p, trackIds: p.trackIds.filter((id) => id !== trackId), updatedAt: Date.now() }
      : p
  );
}

export function reorderPlaylistTracks(
  playlists: Playlist[],
  playlistId: string,
  fromIndex: number,
  toIndex: number
): Playlist[] {
  return playlists.map((p) => {
    if (p.id !== playlistId) return p;
    const trackIds = [...p.trackIds];
    const [removed] = trackIds.splice(fromIndex, 1);
    trackIds.splice(toIndex, 0, removed);
    return { ...p, trackIds, updatedAt: Date.now() };
  });
}

export function getPlaylistTracks(
  playlists: Playlist[],
  playlistId: string,
  allTracks: MusicTrack[]
): MusicTrack[] {
  const playlist = playlists.find((p) => p.id === playlistId);
  if (!playlist) return [];
  const trackMap = new Map(allTracks.map((t) => [t.id, t]));
  return playlist.trackIds.map((id) => trackMap.get(id)).filter(Boolean) as MusicTrack[];
}

export function getStoredQueue(): string[] {
  try {
    const stored = localStorage.getItem(QUEUE_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

export function saveQueue(queue: string[]): void {
  localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue));
}

export function addToQueue(queue: string[], trackId: string, position?: number): string[] {
  const newQueue = [...queue];
  if (position !== undefined && position >= 0 && position <= newQueue.length) {
    newQueue.splice(position, 0, trackId);
  } else {
    newQueue.push(trackId);
  }
  return newQueue;
}

export function removeFromQueue(queue: string[], index: number): string[] {
  const newQueue = [...queue];
  newQueue.splice(index, 1);
  return newQueue;
}

export function reorderQueue(queue: string[], fromIndex: number, toIndex: number): string[] {
  const newQueue = [...queue];
  const [removed] = newQueue.splice(fromIndex, 1);
  newQueue.splice(toIndex, 0, removed);
  return newQueue;
}

export function clearQueue(): void {
  localStorage.removeItem(QUEUE_STORAGE_KEY);
}

export function getStoredHistory(): MusicTrack[] {
  try {
    const stored = localStorage.getItem(HISTORY_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

export function saveHistory(history: MusicTrack[]): void {
  localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
}

export function addToHistory(history: MusicTrack[], track: MusicTrack, maxSize = 100): MusicTrack[] {
  const filtered = history.filter((t) => t.id !== track.id);
  return [track, ...filtered].slice(0, maxSize);
}

export function getStoredFavorites(): string[] {
  try {
    const stored = localStorage.getItem(FAVORITES_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

export function saveFavorites(favorites: string[]): void {
  localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
}

export function toggleFavorite(favorites: string[], trackId: string): string[] {
  if (favorites.includes(trackId)) {
    return favorites.filter((id) => id !== trackId);
  }
  return [...favorites, trackId];
}

export function isFavorite(favorites: string[], trackId: string): boolean {
  return favorites.includes(trackId);
}

export function getStoredRecentlyPlayed(): string[] {
  try {
    const stored = localStorage.getItem(RECENTLY_PLAYED_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

export function saveRecentlyPlayed(recent: string[]): void {
  localStorage.setItem(RECENTLY_PLAYED_KEY, JSON.stringify(recent));
}

export function addToRecentlyPlayed(recent: string[], trackId: string, maxSize = 50): string[] {
  const filtered = recent.filter((id) => id !== trackId);
  return [trackId, ...filtered].slice(0, maxSize);
}

export function getSettings(): DJSettings {
  try {
    const stored = localStorage.getItem(SETTINGS_STORAGE_KEY);
    return stored ? { ...DEFAULT_SETTINGS, ...JSON.parse(stored) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: DJSettings): void {
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}

export function getUniqueArtists(tracks: MusicTrack[]): string[] {
  const artists = new Set<string>();
  tracks.forEach((t) => {
    if (t.artist) artists.add(t.artist);
  });
  return Array.from(artists).sort();
}

export function getUniqueAlbums(tracks: MusicTrack[]): string[] {
  const albums = new Set<string>();
  tracks.forEach((t) => {
    if (t.album) albums.add(t.album);
  });
  return Array.from(albums).sort();
}

export function filterTracksByArtist(tracks: MusicTrack[], artist: string): MusicTrack[] {
  return tracks.filter((t) => t.artist === artist);
}

export function filterTracksByAlbum(tracks: MusicTrack[], album: string): MusicTrack[] {
  return tracks.filter((t) => t.album === album);
}

export function searchTracks(tracks: MusicTrack[], query: string): MusicTrack[] {
  if (!query.trim()) return tracks;
  const lowerQuery = query.toLowerCase();
  return tracks.filter(
    (t) =>
      t.title.toLowerCase().includes(lowerQuery) ||
      t.artist?.toLowerCase().includes(lowerQuery) ||
      t.album?.toLowerCase().includes(lowerQuery)
  );
}

export function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function getNextTrackIndex(
  currentIndex: number,
  queueLength: number,
  repeat: "off" | "one" | "all",
  shuffle: boolean
): number | null {
  if (queueLength === 0) return null;

  if (repeat === "one") return currentIndex;

  if (shuffle) {
    return Math.floor(Math.random() * queueLength);
  }

  const nextIndex = currentIndex + 1;
  if (nextIndex >= queueLength) {
    return repeat === "all" ? 0 : null;
  }
  return nextIndex;
}

export function getPreviousTrackIndex(
  currentIndex: number,
  queueLength: number,
  shuffle: boolean
): number | null {
  if (queueLength === 0) return null;

  if (shuffle) {
    return Math.floor(Math.random() * queueLength);
  }

  const prevIndex = currentIndex - 1;
  if (prevIndex < 0) return null;
  return prevIndex;
}