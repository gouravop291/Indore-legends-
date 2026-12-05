// Google Drive Service for DJ Music System
// Handles OAuth, file listing, folder selection, and metadata extraction

import type {
  GoogleDriveFile,
  MusicTrack,
  GoogleDriveAuthState,
  DriveFolderPickerResult,
  SyncLibraryResult,
} from "../types/dj";

export type { DriveFolderPickerResult, SyncLibraryResult };

const GOOGLE_DRIVE_API_BASE = "https://www.googleapis.com/drive/v3";
const GOOGLE_OAUTH_BASE = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";

// Scopes needed for Google Drive access
const SCOPES = [
  "https://www.googleapis.com/auth/drive.readonly",
  "https://www.googleapis.com/auth/drive.metadata.readonly",
  "https://www.googleapis.com/auth/userinfo.profile",
  "https://www.googleapis.com/auth/userinfo.email",
];

// Audio MIME types supported by browsers
const SUPPORTED_AUDIO_MIME_TYPES = [
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/mp4",
  "audio/m4a",
  "audio/ogg",
  "audio/webm",
  "audio/flac",
  "audio/aac",
];

const SUPPORTED_EXTENSIONS = [".mp3", ".wav", ".m4a", ".ogg", ".webm", ".flac", ".aac"];

// Storage keys
const AUTH_STORAGE_KEY = "indore_legends_dj_google_auth";
const FOLDER_STORAGE_KEY = "indore_legends_dj_drive_folder";
const TRACKS_STORAGE_KEY = "indore_legends_dj_tracks";
const PLAYLISTS_STORAGE_KEY = "indore_legends_dj_playlists";

/**
 * Get stored auth state
 */
export function getStoredAuth(): GoogleDriveAuthState | null {
  try {
    const stored = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!stored) return null;
    const auth = JSON.parse(stored);
    // Check if token is expired
    if (auth.tokenExpiry && Date.now() > auth.tokenExpiry) {
      // Token expired, would need refresh
      return { ...auth, isConnected: false, accessToken: undefined };
    }
    return auth;
  } catch {
    return null;
  }
}

/**
 * Save auth state to localStorage
 */
export function saveAuth(auth: GoogleDriveAuthState): void {
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth));
}

/**
 * Clear auth state
 */
export function clearAuth(): void {
  localStorage.removeItem(AUTH_STORAGE_KEY);
  localStorage.removeItem(FOLDER_STORAGE_KEY);
  localStorage.removeItem(TRACKS_STORAGE_KEY);
}

/**
 * Get stored folder info
 */
export function getStoredFolder(): DriveFolderPickerResult | null {
  try {
    const stored = localStorage.getItem(FOLDER_STORAGE_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

/**
 * Save folder info
 */
export function saveFolder(folder: DriveFolderPickerResult): void {
  localStorage.setItem(FOLDER_STORAGE_KEY, JSON.stringify(folder));
}

/**
 * Build OAuth URL for Google Drive connection
 */
export function buildOAuthUrl(
  clientId: string,
  redirectUri: string,
  state?: string
): string {
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: SCOPES.join(" "),
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
  });
  if (state) params.append("state", state);
  return `${GOOGLE_OAUTH_BASE}?${params.toString()}`;
}

/**
 * Exchange authorization code for tokens
 */
export async function exchangeCodeForTokens(
  code: string,
  clientId: string,
  clientSecret: string,
  redirectUri: string
): Promise<{
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
  scope: string;
} | null> {
  try {
    const response = await fetch(GOOGLE_TOKEN_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      console.error("Token exchange failed:", error);
      return null;
    }

    return await response.json();
  } catch (error) {
    console.error("Token exchange error:", error);
    return null;
  }
}

/**
 * Refresh access token using refresh token
 */
export async function refreshAccessToken(
  refreshToken: string,
  clientId: string,
  clientSecret: string
): Promise<{ access_token: string; expires_in: number } | null> {
  try {
    const response = await fetch(GOOGLE_TOKEN_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        refresh_token: refreshToken,
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: "refresh_token",
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      console.error("Token refresh failed:", error);
      return null;
    }

    return await response.json();
  } catch (error) {
    console.error("Token refresh error:", error);
    return null;
  }
}

/**
 * Get user info from Google
 */
export async function getUserInfo(accessToken: string): Promise<{
  email: string;
  name: string;
  picture: string;
} | null> {
  try {
    const response = await fetch(
      "https://www.googleapis.com/oauth2/v2/userinfo",
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );

    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}

/**
 * Get valid access token (refresh if needed)
 */
export async function getValidAccessToken(
  clientId: string,
  clientSecret: string
): Promise<string | null> {
  const auth = getStoredAuth();
  if (!auth || !auth.isConnected || !auth.refreshToken) return null;

  // Check if token is still valid
  if (auth.tokenExpiry && Date.now() < auth.tokenExpiry - 60000) {
    return auth.accessToken;
  }

  // Refresh token
  const tokens = await refreshAccessToken(
    auth.refreshToken,
    clientId,
    clientSecret
  );
  if (!tokens) return null;

  const newAuth: GoogleDriveAuthState = {
    ...auth,
    accessToken: tokens.access_token,
    tokenExpiry: Date.now() + tokens.expires_in * 1000,
  };
  saveAuth(newAuth);
  return tokens.access_token;
}

/**
 * List files in a Google Drive folder
 */
export async function listDriveFiles(
  folderId: string,
  accessToken: string,
  pageToken?: string
): Promise<{
  files: GoogleDriveFile[];
  nextPageToken?: string;
}> {
  try {
    const params = new URLSearchParams({
      q: `'${folderId}' in parents and trashed = false`,
      fields: "nextPageToken, files(id, name, mimeType, size, modifiedTime, webViewLink, webContentLink, thumbnailLink, parents, properties)",
      pageSize: "100",
      orderBy: "modifiedTime desc",
    });
    if (pageToken) params.append("pageToken", pageToken);

    const response = await fetch(
      `${GOOGLE_DRIVE_API_BASE}/files?${params.toString()}`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );

    if (!response.ok) {
      const error = await response.json();
      console.error("List files failed:", error);
      throw new Error(error.error?.message || "Failed to list files");
    }

    return await response.json();
  } catch (error) {
    console.error("List files error:", error);
    throw error;
  }
}

/**
 * Get file metadata
 */
export async function getFileMetadata(
  fileId: string,
  accessToken: string
): Promise<GoogleDriveFile | null> {
  try {
    const response = await fetch(
      `${GOOGLE_DRIVE_API_BASE}/files/${fileId}?fields=id,name,mimeType,size,modifiedTime,webViewLink,webContentLink,thumbnailLink,parents,properties`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );

    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}

/**
 * Get direct download link for audio file
 * Uses the webContentLink with alt=media for direct streaming
 */
export function getStreamUrl(fileId: string, accessToken: string): string {
  return `${GOOGLE_DRIVE_API_BASE}/files/${fileId}?alt=media`;
}

/**
 * Check if a file is a supported audio file
 */
export function isSupportedAudioFile(file: GoogleDriveFile): boolean {
  if (file.mimeType && SUPPORTED_AUDIO_MIME_TYPES.includes(file.mimeType)) {
    return true;
  }
  if (file.name) {
    const ext = file.name.toLowerCase().substring(file.name.lastIndexOf("."));
    return SUPPORTED_EXTENSIONS.includes(ext);
  }
  return false;
}

/**
 * Extract metadata from file name and properties
 */
export function extractTrackMetadata(
  file: GoogleDriveFile,
  userName: string
): Partial<MusicTrack> {
  const name = file.name || "Unknown Track";
  const extIndex = name.lastIndexOf(".");
  const baseName = extIndex > 0 ? name.substring(0, extIndex) : name;

  // Try to parse "Artist - Title" format
  let title = baseName;
  let artist: string | undefined;
  const dashIndex = baseName.indexOf(" - ");
  if (dashIndex > 0) {
    artist = baseName.substring(0, dashIndex).trim();
    title = baseName.substring(dashIndex + 3).trim();
  }

  // Check for properties
  const props = file.properties || {};
  const duration = props.duration ? parseInt(props.duration, 10) : undefined;
  const album = props.album;
  const trackArtist = props.artist;

  return {
    title,
    artist: trackArtist || artist,
    album,
    duration: duration || 0,
    fileType: file.mimeType || "audio/mpeg",
    driveFileId: file.id,
    driveFileName: file.name,
    thumbnailUrl: file.thumbnailLink,
    addedAt: Date.now(),
    addedBy: userName,
    isFavorite: false,
    playCount: 0,
  };
}

/**
 * Convert Google Drive file to MusicTrack
 */
export function driveFileToTrack(
  file: GoogleDriveFile,
  userName: string,
  streamUrl: string
): MusicTrack {
  const metadata = extractTrackMetadata(file, userName);
  return {
    id: `drive_${file.id}`,
    title: metadata.title || file.name || "Unknown Track",
    artist: metadata.artist,
    album: metadata.album,
    duration: metadata.duration || 0,
    fileType: metadata.fileType,
    driveFileId: file.id,
    driveFileName: file.name || "",
    thumbnailUrl: metadata.thumbnailUrl,
    downloadUrl: streamUrl,
    addedAt: metadata.addedAt,
    addedBy: metadata.addedBy,
    isFavorite: metadata.isFavorite,
    playCount: metadata.playCount,
    lastPlayedAt: metadata.lastPlayedAt,
  };
}

/**
 * Sync library from Google Drive folder
 */
export async function syncLibrary(
  clientId: string,
  clientSecret: string
): Promise<SyncLibraryResult> {
  const auth = getStoredAuth();
  const folder = getStoredFolder();
  if (!auth || !auth.isConnected || !folder) {
    throw new Error("Not connected to Google Drive or no folder selected");
  }

  const accessToken = await getValidAccessToken(clientId, clientSecret);
  if (!accessToken) {
    throw new Error("Failed to get valid access token");
  }

  try {
    const existingTracks = getStoredTracks();
    const existingMap = new Map(existingTracks.map((t) => [t.driveFileId, t]));

    const newTracks: MusicTrack[] = [];
    const updatedTracks: MusicTrack[] = [];
    const errors: string[] = [];
    let processedCount = 0;

    let pageToken: string | undefined;
    do {
      const result = await listDriveFiles(folder.folderId, accessToken, pageToken);
      pageToken = result.nextPageToken;

      for (const file of result.files) {
        if (!isSupportedAudioFile(file)) continue;

        try {
          const streamUrl = getStreamUrl(file.id, accessToken);
          const track = driveFileToTrack(file, auth.userName || "Admin", streamUrl);
          const existing = existingMap.get(file.id);

          if (existing) {
            // Update existing track
            const updated: MusicTrack = {
              ...existing,
              ...track,
              id: existing.id, // Preserve original ID
              playCount: existing.playCount,
              isFavorite: existing.isFavorite,
              lastPlayedAt: existing.lastPlayedAt,
            };
            updatedTracks.push(updated);
          } else {
            newTracks.push(track);
          }
          processedCount++;
        } catch (err) {
          errors.push(`Failed to process ${file.name}: ${err}`);
        }
      }
    } while (pageToken);

    // Find removed tracks
    const currentDriveIds = new Set(newTracks.map((t) => t.driveFileId));
    currentDriveIds.forEach((id) => currentDriveIds.add(id));
    updatedTracks.forEach((t) => currentDriveIds.add(t.driveFileId));

    const removedTracks = existingTracks.filter(
      (t) => !currentDriveIds.has(t.driveFileId)
    );

    // Merge tracks
    const allTracks = [
      ...existingTracks.filter((t) => currentDriveIds.has(t.driveFileId)),
      ...updatedTracks,
      ...newTracks,
    ];

    saveTracks(allTracks);

    return {
      tracks: allTracks,
      newTracks: newTracks.length,
      updatedTracks: updatedTracks.length,
      removedTracks: removedTracks.length,
      errors,
    };
  } catch (error) {
    console.error("Sync library error:", error);
    throw error;
  }
}

/**
 * Get stored tracks
 */
export function getStoredTracks(): MusicTrack[] {
  try {
    const stored = localStorage.getItem(TRACKS_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

/**
 * Save tracks to localStorage
 */
export function saveTracks(tracks: MusicTrack[]): void {
  localStorage.setItem(TRACKS_STORAGE_KEY, JSON.stringify(tracks));
}

/**
 * Search tracks
 */
export function searchTracks(
  tracks: MusicTrack[],
  query: string
): MusicTrack[] {
  if (!query.trim()) return tracks;
  const lowerQuery = query.toLowerCase();
  return tracks.filter(
    (t) =>
      t.title.toLowerCase().includes(lowerQuery) ||
      t.artist?.toLowerCase().includes(lowerQuery) ||
      t.album?.toLowerCase().includes(lowerQuery)
  );
}

/**
 * Filter tracks by criteria
 */
export function filterTracks(
  tracks: MusicTrack[],
  filters: {
    artist?: string;
    album?: string;
    favoritesOnly?: boolean;
    minDuration?: number;
    maxDuration?: number;
  }
): MusicTrack[] {
  return tracks.filter((t) => {
    if (filters.artist && t.artist !== filters.artist) return false;
    if (filters.album && t.album !== filters.album) return false;
    if (filters.favoritesOnly && !t.isFavorite) return false;
    if (filters.minDuration && t.duration < filters.minDuration) return false;
    if (filters.maxDuration && t.duration > filters.maxDuration) return false;
    return true;
  });
}

/**
 * Get unique artists from tracks
 */
export function getUniqueArtists(tracks: MusicTrack[]): string[] {
  const artists = new Set<string>();
  tracks.forEach((t) => {
    if (t.artist) artists.add(t.artist);
  });
  return Array.from(artists).sort();
}

/**
 * Get unique albums from tracks
 */
export function getUniqueAlbums(tracks: MusicTrack[]): string[] {
  const albums = new Set<string>();
  tracks.forEach((t) => {
    if (t.album) albums.add(t.album);
  });
  return Array.from(albums).sort();
}