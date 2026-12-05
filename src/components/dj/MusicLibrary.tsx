// Music Library Component
// Displays track list with search, filter, and play functionality

import React, { useState, useMemo, useCallback } from "react";
import { Search, Filter, Music, Heart, PlayCircle, PauseCircle, Clock, User, Album, Shuffle, Loader2 } from "lucide-react";
import type { MusicTrack } from "../../types/dj";
import { searchTracks, filterTracks, getUniqueArtists, getUniqueAlbums } from "../../services/googleDriveService";
import { formatDuration } from "../../utils/formatters";

interface MusicLibraryProps {
  tracks: MusicTrack[];
  onPlayTrack: (track: MusicTrack, queue?: MusicTrack[], startIndex?: number) => void;
  onAddToQueue?: (track: MusicTrack) => void;
  onToggleFavorite?: (trackId: string) => void;
  isFavorite?: (trackId: string) => boolean;
  currentTrackId?: string | null;
  isPlaying?: boolean;
  className?: string;
}

export function MusicLibrary({
  tracks,
  onPlayTrack,
  onAddToQueue,
  onToggleFavorite,
  isFavorite,
  currentTrackId,
  isPlaying,
  className = "",
}: MusicLibraryProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedArtist, setSelectedArtist] = useState<string | "all">("all");
  const [selectedAlbum, setSelectedAlbum] = useState<string | "all">("all");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [sortBy, setSortBy] = useState<"title" | "artist" | "album" | "duration" | "addedAt">("addedAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  const artists = useMemo(() => getUniqueArtists(tracks), [tracks]);
  const albums = useMemo(() => getUniqueAlbums(tracks), [tracks]);

  const filteredTracks = useMemo(() => {
    let result = tracks;

    if (searchQuery.trim()) {
      result = searchTracks(result, searchQuery);
    }

    result = filterTracks(result, {
      artist: selectedArtist === "all" ? undefined : selectedArtist,
      album: selectedAlbum === "all" ? undefined : selectedAlbum,
      favoritesOnly,
    });

    result = [...result].sort((a, b) => {
      let aVal: any = a[sortBy];
      let bVal: any = b[sortBy];

      if (sortBy === "addedAt") {
        aVal = a.addedAt;
        bVal = b.addedAt;
      }

      if (aVal == null && bVal == null) return 0;
      if (aVal == null) return 1;
      if (bVal == null) return -1;

      if (typeof aVal === "string") aVal = aVal.toLowerCase();
      if (typeof bVal === "string") bVal = bVal.toLowerCase();

      const comparison = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
      return sortOrder === "asc" ? comparison : -comparison;
    });

    return result;
  }, [tracks, searchQuery, selectedArtist, selectedAlbum, favoritesOnly, sortBy, sortOrder, isFavorite]);

  const handlePlayTrack = useCallback(
    (track: MusicTrack, index: number) => {
      onPlayTrack(track, filteredTracks, index);
    },
    [onPlayTrack, filteredTracks]
  );

  const handleKeyDown = (e: React.KeyboardEvent, track: MusicTrack, index: number) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handlePlayTrack(track, index);
    }
  };

  return (
    <div className={`music-library ${className}`}>
      <div style={{ display: "flex", flexDirection: "column", gap: 16, height: "100%" }}>
        <div className="library-toolbar glass-card" style={{ padding: 16 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
            <div style={{ position: "relative", flex: 1, minWidth: 200, maxWidth: 400 }}>
              <Search
                style={{
                  position: "absolute",
                  left: 14,
                  top: "50%",
                  transform: "translateY(-50%)",
                  size: 18,
                  color: "var(--muted)",
                  pointerEvents: "none",
                }}
              />
              <input
                type="text"
                placeholder="Search tracks, artists, albums..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: "100%",
                  padding: "12px 16px 12px 44px",
                  borderRadius: 12,
                  border: "1px solid rgba(148,163,184,0.2)",
                  background: "rgba(5,8,22,0.8)",
                  color: "var(--text)",
                  fontSize: 14,
                  fontFamily: "inherit",
                  outline: "none",
                  transition: "border-color 0.2s, box-shadow 0.2s",
                }}
                onFocus={(e) => e.target.style.borderColor = "var(--gold)"}
                onBlur={(e) => e.target.style.borderColor = "rgba(148,163,184,0.2)"}
              />
            </div>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                className={`filter-toggle ${showFilters ? "active" : ""}`}
                onClick={() => setShowFilters(!showFilters)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "10px 16px",
                  borderRadius: 10,
                  border: "1px solid rgba(148,163,184,0.2)",
                  background: showFilters ? "rgba(251,191,36,0.15)" : "rgba(5,8,22,0.8)",
                  color: showFilters ? "var(--gold)" : "var(--text)",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                  transition: "all 0.2s",
                }}
              >
                <Filter size={16} />
                Filters
              </button>

              <button
                className={`shuffle-btn ${sortBy === "shuffle" ? "active" : ""}`}
                onClick={() => {
                  setSortBy((prev) => (prev === "addedAt" ? "title" : "addedAt"));
                  setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "10px 16px",
                  borderRadius: 10,
                  border: "1px solid rgba(148,163,184,0.2)",
                  background: "rgba(5,8,22,0.8)",
                  color: "var(--text)",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                  transition: "all 0.2s",
                }}
              >
                <Shuffle size={16} />
                Sort
              </button>
            </div>
          </div>

          {showFilters && (
            <div style={{ marginTop: 16, display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <label style={{ fontSize: 12, color: "var(--muted)", whiteSpace: "nowrap" }}>Artist:</label>
                <select
                  value={selectedArtist}
                  onChange={(e) => setSelectedArtist(e.target.value)}
                  style={{
                    padding: "8px 12px",
                    borderRadius: 8,
                    border: "1px solid rgba(148,163,184,0.2)",
                    background: "rgba(5,8,22,0.8)",
                    color: "var(--text)",
                    fontSize: 13,
                    fontFamily: "inherit",
                    minWidth: 160,
                  }}
                >
                  <option value="all">All Artists</option>
                  {artists.map((artist) => (
                    <option key={artist} value={artist}>{artist}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <label style={{ fontSize: 12, color: "var(--muted)", whiteSpace: "nowrap" }}>Album:</label>
                <select
                  value={selectedAlbum}
                  onChange={(e) => setSelectedAlbum(e.target.value)}
                  style={{
                    padding: "8px 12px",
                    borderRadius: 8,
                    border: "1px solid rgba(148,163,184,0.2)",
                    background: "rgba(5,8,22,0.8)",
                    color: "var(--text)",
                    fontSize: 13,
                    fontFamily: "inherit",
                    minWidth: 160,
                  }}
                >
                  <option value="all">All Albums</option>
                  {albums.map((album) => (
                    <option key={album} value={album}>{album}</option>
                  ))}
                </select>
              </div>

              <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 13 }}>
                <input
                  type="checkbox"
                  checked={favoritesOnly}
                  onChange={(e) => setFavoritesOnly(e.target.checked)}
                  style={{
                    width: 16,
                    height: 16,
                    accentColor: "var(--gold)",
                    cursor: "pointer",
                  }}
                />
                <Heart size={16} style={{ color: favoritesOnly ? "var(--gold)" : "var(--muted)" }} />
                Favorites only
              </label>
            </div>
          )}
        </div>

        <div className="library-stats" style={{ fontSize: 13, color: "var(--muted)", padding: "0 4px" }}>
          {filteredTracks.length} of {tracks.length} tracks
          {searchQuery && <span> · filtered by "{searchQuery}"</span>}
          {selectedArtist !== "all" && <span> · {selectedArtist}</span>}
          {selectedAlbum !== "all" && <span> · {selectedAlbum}</span>}
          {favoritesOnly && <span> · favorites only</span>}
        </div>

        {filteredTracks.length === 0 ? (
          <div className="library-empty glass-card" style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 40, textAlign: "center" }}>
            <Music size={64} style={{ color: "var(--muted)", opacity: 0.5, marginBottom: 16 }} />
            <h3 style={{ margin: "0 0 8px", fontSize: 20, fontWeight: 700, color: "var(--text)" }}>
              No tracks found
            </h3>
            <p style={{ margin: 0, fontSize: 14, color: "var(--muted)" }}>
              {searchQuery || selectedArtist !== "all" || selectedAlbum !== "all" || favoritesOnly
                ? "Try adjusting your search or filters"
                : "Connect Google Drive and sync your music library"}
            </p>
          </div>
        ) : (
          <div className="library-list" style={{ flex: 1, overflow: "auto" }}>
            <div className="track-list-header" style={{ display: "grid", gridTemplateColumns: "40px 1fr 140px 120px 100px 50px", gap: 12, padding: "12px 8px", fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.05em", borderBottom: "1px solid rgba(148,163,184,0.1)", position: "sticky", top: 0, background: "rgba(3,7,20,0.9)", backdropFilter: "blur(10px)", zIndex: 10 }}>
              <div></div>
              <div>Title</div>
              <div>Artist</div>
              <div>Album</div>
              <div>Duration</div>
              <div></div>
            </div>
            <div className="track-rows">
              {filteredTracks.map((track, index) => {
                const isCurrent = track.id === currentTrackId;
                const isFav = isFavorite?.(track.id);

                return (
                  <button
                    key={track.id}
                    onClick={() => handlePlayTrack(track, index)}
                    onKeyDown={(e) => handleKeyDown(e, track, index)}
                    className={`track-row ${isCurrent ? "playing" : ""}`}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "40px 1fr 140px 120px 100px 50px",
                      gap: 12,
                      alignItems: "center",
                      padding: "12px 8px",
                      background: isCurrent ? "rgba(251,191,36,0.08)" : index % 2 === 0 ? "rgba(148,163,184,0.02)" : "transparent",
                      border: "none",
                      borderBottom: "1px solid rgba(148,163,184,0.06)",
                      color: "var(--text)",
                      fontSize: 14,
                      fontFamily: "inherit",
                      textAlign: "left",
                      cursor: "pointer",
                      transition: "background 0.2s",
                      position: "relative",
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = isCurrent ? "rgba(251,191,36,0.12)" : "rgba(148,163,184,0.05)"}
                    onMouseLeave={(e) => e.currentTarget.style.background = isCurrent ? "rgba(251,191,36,0.08)" : index % 2 === 0 ? "rgba(148,163,184,0.02)" : "transparent"}
                    tabIndex={0}
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
                      {isCurrent && isPlaying ? (
                        <div className="equalizer" style={{ display: "flex", gap: 2, height: 16, alignItems: "flex-end" }}>
                          <span style={{ width: 3, background: "var(--gold)", animation: "eq 0.6s ease-in-out infinite" }}></span>
                          <span style={{ width: 3, background: "var(--gold)", animation: "eq 0.6s ease-in-out infinite 0.1s" }}></span>
                          <span style={{ width: 3, background: "var(--gold)", animation: "eq 0.6s ease-in-out infinite 0.2s" }}></span>
                          <style jsx>{`
                            @keyframes eq {
                              0%, 100% { height: 20%; }
                              50% { height: 100%; }
                            }
                          `}</style>
                        </div>
                      ) : isCurrent ? (
                        <PauseCircle size={20} style={{ color: "var(--gold)" }} />
                      ) : (
                        <PlayCircle
                          size={20}
                          style={{
                            color: "var(--muted)",
                            opacity: 0,
                            transition: "opacity 0.2s, color 0.2s",
                          }}
                        />
                      )}
                    </div>

                    <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
                      <div style={{ fontWeight: isCurrent ? 800 : 600, color: isCurrent ? "var(--gold)" : "var(--text)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {track.title}
                      </div>
                      {track.album && (
                        <div style={{ fontSize: 12, color: "var(--muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {track.album}
                        </div>
                      )}
                    </div>

                    <div style={{ fontSize: 13, color: "var(--muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {track.artist || "Unknown Artist"}
                    </div>

                    <div style={{ fontSize: 13, color: "var(--muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {track.album || "—"}
                    </div>

                    <div style={{ fontSize: 13, fontVariantNumeric: "tabular-nums", color: "var(--muted)" }}>
                      {formatDuration(track.duration)}
                    </div>

                    <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 8 }}>
                      {onToggleFavorite && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleFavorite(track.id);
                          }}
                          style={{
                            padding: 6,
                            borderRadius: 8,
                            background: isFav ? "rgba(251,191,36,0.2)" : "transparent",
                            border: "none",
                            color: isFav ? "var(--gold)" : "var(--muted)",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            transition: "all 0.2s",
                          }}
                          aria-label={isFav ? "Remove from favorites" : "Add to favorites"}
                        >
                          <Heart size={18} style={{ fill: isFav ? "currentColor" : "none" }} />
                        </button>
                      )}
                      {onAddToQueue && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onAddToQueue(track);
                          }}
                          style={{
                            padding: 6,
                            borderRadius: 8,
                            background: "transparent",
                            border: "none",
                            color: "var(--muted)",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            transition: "all 0.2s",
                          }}
                          aria-label="Add to queue"
                        >
                          <svg size={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                            <path d="M12 5v14M19 12H5" />
                          </svg>
                        </button>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}