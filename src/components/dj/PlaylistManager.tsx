// Playlist Manager Component
// Handles create, edit, delete, reorder playlists

import React, { useState, useCallback } from "react";
import { Plus, Trash2, Edit, Music, Heart, Play, Shuffle, MoreVertical, X, Check, ChevronDown, GripVertical } from "lucide-react";
import type { Playlist, MusicTrack } from "../../types/dj";
import {
  getStoredPlaylists,
  savePlaylists,
  createPlaylist,
  updatePlaylist,
  deletePlaylist,
  addTracksToPlaylist,
  removeTrackFromPlaylist,
  reorderPlaylistTracks,
  getPlaylistTracks,
} from "../../services/musicService";

interface PlaylistManagerProps {
  allTracks: MusicTrack[];
  onPlayPlaylist?: (playlist: Playlist, tracks: MusicTrack[]) => void;
  onAddToQueue?: (tracks: MusicTrack[]) => void;
  className?: string;
}

export function PlaylistManager({
  allTracks,
  onPlayPlaylist,
  onAddToQueue,
  className = "",
}: PlaylistManagerProps) {
  const [playlists, setPlaylists] = useState<Playlist[]>(() => getStoredPlaylists());
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingPlaylist, setEditingPlaylist] = useState<Playlist | null>(null);
  const [expandedPlaylist, setExpandedPlaylist] = useState<string | null>(null);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [newPlaylistDescription, setNewPlaylistDescription] = useState("");

  const handleCreatePlaylist = useCallback(() => {
    if (!newPlaylistName.trim()) return;
    const playlist = createPlaylist(newPlaylistName.trim(), newPlaylistDescription.trim(), "Admin");
    setPlaylists((prev) => [...prev, playlist]);
    savePlaylists([...playlists, playlist]);
    setShowCreateModal(false);
    setNewPlaylistName("");
    setNewPlaylistDescription("");
  }, [newPlaylistName, newPlaylistDescription, playlists]);

  const handleUpdatePlaylist = useCallback(
    (playlistId: string, updates: Partial<Playlist>) => {
      const updated = updatePlaylist(playlists, playlistId, updates);
      setPlaylists(updated);
      savePlaylists(updated);
      setEditingPlaylist(null);
    },
    [playlists]
  );

  const handleDeletePlaylist = useCallback(
    (playlistId: string) => {
      const updated = deletePlaylist(playlists, playlistId);
      setPlaylists(updated);
      savePlaylists(updated);
      setExpandedPlaylist(null);
    },
    [playlists]
  );

  const handleAddTracks = useCallback(
    (playlistId: string, trackIds: string[]) => {
      const updated = addTracksToPlaylist(playlists, playlistId, trackIds);
      setPlaylists(updated);
      savePlaylists(updated);
    },
    [playlists]
  );

  const handleRemoveTrack = useCallback(
    (playlistId: string, trackId: string) => {
      const updated = removeTrackFromPlaylist(playlists, playlistId, trackId);
      setPlaylists(updated);
      savePlaylists(updated);
    },
    [playlists]
  );

  const handleReorderTracks = useCallback(
    (playlistId: string, fromIndex: number, toIndex: number) => {
      const updated = reorderPlaylistTracks(playlists, playlistId, fromIndex, toIndex);
      setPlaylists(updated);
      savePlaylists(updated);
    },
    [playlists]
  );

  const handlePlay = useCallback(
    (playlist: Playlist) => {
      const tracks = getPlaylistTracks(playlists, playlist.id, allTracks);
      onPlayPlaylist?.(playlist, tracks);
    },
    [playlists, allTracks, onPlayPlaylist]
  );

  const handleShufflePlay = useCallback(
    (playlist: Playlist) => {
      const tracks = getPlaylistTracks(playlists, playlist.id, allTracks);
      const shuffled = [...tracks].sort(() => Math.random() - 0.5);
      onPlayPlaylist?.(playlist, shuffled);
    },
    [playlists, allTracks, onPlayPlaylist]
  );

  const handleAddAllToQueue = useCallback(
    (playlist: Playlist) => {
      const tracks = getPlaylistTracks(playlists, playlist.id, allTracks);
      onAddToQueue?.(tracks);
    },
    [playlists, allTracks, onAddToQueue]
  );

  return (
    <div className={`playlist-manager ${className}`} style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div className="playlist-header glass-card" style={{ padding: 16, display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: "linear-gradient(135deg, var(--gold), #f59e0b)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Music size={22} style={{ color: "#030714" }} />
          </div>
          <div>
            <h3 style={{ margin: "0 0 2px", fontSize: 20, fontWeight: 900, color: "var(--text)" }}>Playlists</h3>
            <p style={{ margin: 0, fontSize: 12, color: "var(--muted)" }}>{playlists.length} playlists</p>
          </div>
        </div>
        <button
          className="hype-btn"
          onClick={() => setShowCreateModal(true)}
          style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 16px" }}
        >
          <Plus size={18} />
          Create Playlist
        </button>
      </div>

      {playlists.length === 0 ? (
        <div className="playlist-empty glass-card" style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 40, textAlign: "center", marginTop: 16 }}>
          <Music size={64} style={{ color: "var(--muted)", opacity: 0.5, marginBottom: 16 }} />
          <h3 style={{ margin: "0 0 8px", fontSize: 20, fontWeight: 700, color: "var(--text)" }}>No playlists yet</h3>
          <p style={{ margin: "0 0 24px", fontSize: 14, color: "var(--muted)", maxWidth: 300 }}>
            Create your first playlist to organize your favorite tracks for matches and events
          </p>
          <button className="hype-btn" onClick={() => setShowCreateModal(true)}>
            <Plus size={18} style={{ marginRight: 8 }} />
            Create Playlist
          </button>
        </div>
      ) : (
        <div className="playlist-list" style={{ flex: 1, overflow: "auto", marginTop: 16 }}>
          {playlists.map((playlist) => {
            const tracks = getPlaylistTracks(playlists, playlist.id, allTracks);
            const isExpanded = expandedPlaylist === playlist.id;

            return (
              <div key={playlist.id} className="playlist-item glass-card" style={{ marginBottom: 12, overflow: "hidden" }}>
                <div
                  className="playlist-header-row"
                  onClick={() => setExpandedPlaylist(isExpanded ? null : playlist.id)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: 16,
                    cursor: "pointer",
                    transition: "background 0.2s",
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = "rgba(148,163,184,0.05)"}
                  onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
                >
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 12,
                      background: "linear-gradient(135deg, var(--emerald), var(--cyan))",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <Music size={24} style={{ color: "#030714" }} />
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <h4 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "var(--text)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {playlist.name}
                      </h4>
                      {playlist.description && (
                        <span style={{ fontSize: 11, color: "var(--muted)", background: "rgba(148,163,184,0.1)", padding: "2px 8px", borderRadius: 6 }}>
                          {playlist.description}
                        </span>
                      )}
                    </div>
                    <div style={{ marginTop: 4, fontSize: 12, color: "var(--muted)", display: "flex", gap: 16, flexWrap: "wrap" }}>
                      <span>{tracks.length} tracks</span>
                      <span>{playlist.playCount || 0} plays</span>
                      <span>{new Date(playlist.updatedAt).toLocaleDateString()}</span>
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePlay(playlist);
                      }}
                      className="icon-btn"
                      style={{ padding: 10 }}
                      aria-label="Play playlist"
                    >
                      <Play size={20} style={{ color: "var(--gold)" }} />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleShufflePlay(playlist);
                      }}
                      className="icon-btn"
                      style={{ padding: 10 }}
                      aria-label="Shuffle play"
                    >
                      <Shuffle size={20} />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleAddAllToQueue(playlist);
                      }}
                      className="icon-btn"
                      style={{ padding: 10 }}
                      aria-label="Add to queue"
                    >
                      <svg size={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 5v14M19 12H5" />
                      </svg>
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingPlaylist(playlist);
                      }}
                      className="icon-btn"
                      style={{ padding: 10 }}
                      aria-label="Edit playlist"
                    >
                      <Edit size={18} />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (window.confirm(`Delete "${playlist.name}" playlist?`)) {
                          handleDeletePlaylist(playlist.id);
                        }
                      }}
                      className="icon-btn"
                      style={{ padding: 10 }}
                      aria-label="Delete playlist"
                    >
                      <Trash2 size={18} style={{ color: "var(--coral)" }} />
                    </button>
                    <ChevronDown
                      size={20}
                      style={{
                        color: "var(--muted)",
                        transition: "transform 0.2s",
                        transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)",
                      }}
                    />
                  </div>
                </div>

                {isExpanded && (
                  <div className="playlist-tracks" style={{ borderTop: "1px solid rgba(148,163,184,0.1)", maxHeight: 400, overflow: "auto" }}>
                    {tracks.length === 0 ? (
                      <div style={{ padding: 24, textAlign: "center", color: "var(--muted)" }}>
                        <Music size={32} style={{ marginBottom: 8, opacity: 0.5 }} />
                        <p>No tracks in this playlist</p>
                        <p style={{ fontSize: 12, marginTop: 4 }}>Add tracks from the Music Library</p>
                      </div>
                    ) : (
                      <div style={{ padding: "8 16 16" }}>
                        {tracks.map((track, index) => (
                          <div
                            key={track.id}
                            className="playlist-track-row"
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 12,
                              padding: "10px 8px",
                              borderRadius: 8,
                              transition: "background 0.2s",
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.background = "rgba(148,163,184,0.05)"}
                            onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
                          >
                            <div
                              className="drag-handle"
                              style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                width: 28,
                                height: 28,
                                color: "var(--muted)",
                                cursor: "grab",
                                opacity: 0.5,
                              }}
                            >
                              <GripVertical size={16} />
                            </div>
                            <div style={{ width: 40, height: 40, borderRadius: 8, background: "rgba(148,163,184,0.1)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                              <Music size={18} style={{ color: "var(--muted)" }} />
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontWeight: 600, fontSize: 14, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                {track.title}
                              </div>
                              <div style={{ fontSize: 12, color: "var(--muted)" }}>
                                {track.artist || "Unknown Artist"}
                              </div>
                            </div>
                            <div style={{ fontSize: 12, color: "var(--muted)", fontVariantNumeric: "tabular-nums", minWidth: 50, textAlign: "right" }}>
                              {track.duration > 0 ? `${Math.floor(track.duration / 60)}:${String(track.duration % 60).padStart(2, "0")}` : "—"}
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveTrack(playlist.id, track.id);
                              }}
                              className="icon-btn"
                              style={{ padding: 6, opacity: 0.7 }}
                              aria-label="Remove from playlist"
                            >
                              <X size={16} style={{ color: "var(--coral)" }} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {showCreateModal && (
        <div className="modal-backdrop" onClick={() => setShowCreateModal(false)}>
          <div className="modal-box" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 20px", fontSize: 20, fontWeight: 900, color: "var(--text)", padding: "20px 20px 0" }}>Create Playlist</h3>
            <div style={{ padding: "0 20px", display: "flex", flexDirection: "column", gap: 16 }}>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "var(--text)", marginBottom: 8 }}>
                  Playlist Name *
                </label>
                <input
                  type="text"
                  value={newPlaylistName}
                  onChange={(e) => setNewPlaylistName(e.target.value)}
                  placeholder="My Match Day Mix"
                  style={{
                    width: "100%",
                    padding: "12px 16px",
                    borderRadius: 10,
                    border: "1px solid rgba(148,163,184,0.2)",
                    background: "rgba(5,8,22,0.8)",
                    color: "var(--text)",
                    fontSize: 14,
                    fontFamily: "inherit",
                    outline: "none",
                  }}
                  autoFocus
                  maxLength={50}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "var(--text)", marginBottom: 8 }}>
                  Description (optional)
                </label>
                <textarea
                  value={newPlaylistDescription}
                  onChange={(e) => setNewPlaylistDescription(e.target.value)}
                  placeholder="Tracks for pre-match hype..."
                  rows={3}
                  style={{
                    width: "100%",
                    padding: "12px 16px",
                    borderRadius: 10,
                    border: "1px solid rgba(148,163,184,0.2)",
                    background: "rgba(5,8,22,0.8)",
                    color: "var(--text)",
                    fontSize: 14,
                    fontFamily: "inherit",
                    outline: "none",
                    resize: "vertical",
                  }}
                  maxLength={200}
                />
              </div>
            </div>
            <div style={{ display: "flex", gap: 12, padding: "20px", borderTop: "1px solid rgba(148,163,184,0.15)" }}>
              <button className="ghost-pill" style={{ flex: 1 }} onClick={() => setShowCreateModal(false)}>
                Cancel
              </button>
              <button className="hype-btn" style={{ flex: 1 }} onClick={handleCreatePlaylist} disabled={!newPlaylistName.trim()}>
                Create Playlist
              </button>
            </div>
          </div>
        </div>
      )}

      {editingPlaylist && (
        <div className="modal-backdrop" onClick={() => setEditingPlaylist(null)}>
          <div className="modal-box" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 20px", fontSize: 20, fontWeight: 900, color: "var(--text)", padding: "20px 20px 0" }}>Edit Playlist</h3>
            <div style={{ padding: "0 20px", display: "flex", flexDirection: "column", gap: 16 }}>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "var(--text)", marginBottom: 8 }}>
                  Playlist Name *
                </label>
                <input
                  type="text"
                  defaultValue={editingPlaylist.name}
                  onBlur={(e) => handleUpdatePlaylist(editingPlaylist.id, { name: e.target.value.trim() })}
                  style={{
                    width: "100%",
                    padding: "12px 16px",
                    borderRadius: 10,
                    border: "1px solid rgba(148,163,184,0.2)",
                    background: "rgba(5,8,22,0.8)",
                    color: "var(--text)",
                    fontSize: 14,
                    fontFamily: "inherit",
                    outline: "none",
                  }}
                  autoFocus
                  maxLength={50}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "var(--text)", marginBottom: 8 }}>
                  Description
                </label>
                <textarea
                  defaultValue={editingPlaylist.description || ""}
                  onBlur={(e) => handleUpdatePlaylist(editingPlaylist.id, { description: e.target.value.trim() })}
                  rows={3}
                  style={{
                    width: "100%",
                    padding: "12px 16px",
                    borderRadius: 10,
                    border: "1px solid rgba(148,163,184,0.2)",
                    background: "rgba(5,8,22,0.8)",
                    color: "var(--text)",
                    fontSize: 14,
                    fontFamily: "inherit",
                    outline: "none",
                    resize: "vertical",
                  }}
                  maxLength={200}
                />
              </div>
            </div>
            <div style={{ display: "flex", gap: 12, padding: "20px", borderTop: "1px solid rgba(148,163,184,0.15)" }}>
              <button className="hype-btn" style={{ flex: 1 }} onClick={() => setEditingPlaylist(null)}>
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}