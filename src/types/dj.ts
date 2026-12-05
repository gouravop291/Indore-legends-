export interface GoogleDriveFile {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  webViewLink?: string;
  webContentLink?: string;
  thumbnailLink?: string;
  parents?: string[];
  properties?: Record<string, string>;
}

export interface MusicTrack {
  id: string;
  title: string;
  artist?: string;
  album?: string;
  duration: number;
  fileType: string;
  driveFileId: string;
  driveFileName: string;
  thumbnailUrl?: string;
  downloadUrl?: string;
  addedAt: number;
  addedBy: string;
  isFavorite?: boolean;
  playCount?: number;
  lastPlayedAt?: number;
}

export interface Playlist {
  id: string;
  name: string;
  description?: string;
  trackIds: string[];
  createdAt: number;
  updatedAt: number;
  createdBy: string;
  isPublic: boolean;
  artworkUrl?: string;
  playCount?: number;
}

export interface DJSession {
  id: string;
  mode: "everyone" | "matchday";
  adminId: string;
  adminName: string;
  status: "waiting" | "live" | "ended";
  currentTrackId: string | null;
  currentTrack?: MusicTrack;
  playbackPosition: number;
  isPlaying: boolean;
  playlistId: string | null;
  playlist?: Playlist;
  queue: string[];
  volume: number;
  startedAt: number;
  endedAt?: number;
  listeners: DJListener[];
  matchDayInfo?: MatchDayInfo;
}

export interface DJListener {
  userId: string;
  userName: string;
  joinedAt: number;
  isSynced: boolean;
  lastSyncAt: number;
  localVolume: number;
}

export interface MatchDayInfo {
  matchId: string;
  matchTitle: string;
  teamA: string;
  teamB: string;
  startTime: number;
  sessionType: "pre_match" | "innings_break" | "post_match" | "celebration";
}

export interface DJSyncState {
  sessionId: string | null;
  trackId: string | null;
  position: number;
  isPlaying: boolean;
  serverTimestamp: number;
  volume: number;
  queue: string[];
  playlistId: string | null;
  listeners: number;
}

export interface GoogleDriveAuthState {
  isConnected: boolean;
  accessToken?: string;
  refreshToken?: string;
  tokenExpiry?: number;
  folderId?: string;
  folderName?: string;
  userEmail?: string;
  userName?: string;
  userPicture?: string;
}

export interface MusicPlayerState {
  currentTrack: MusicTrack | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeat: "off" | "one" | "all";
  queue: MusicTrack[];
  queueIndex: number;
  isLoading: boolean;
  error: string | null;
}

export type DJMode = "everyone" | "matchday";
export type DJSessionStatus = "waiting" | "live" | "ended";
export type RepeatMode = "off" | "one" | "all";
export type AudioSourceType = "google_drive" | "local" | "stream";

export interface DriveFolderPickerResult {
  folderId: string;
  folderName: string;
  fileCount: number;
}

export interface SyncLibraryResult {
  tracks: MusicTrack[];
  newTracks: number;
  updatedTracks: number;
  removedTracks: number;
  errors: string[];
}