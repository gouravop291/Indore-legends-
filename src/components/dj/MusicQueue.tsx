// Music Queue Component
// Displays and manages the upcoming track queue

import React, { useState, useCallback } from "react";
import { ListMusic, X, GripVertical, Heart, PlayCircle, PauseCircle, Trash2, ChevronUp, ChevronDown } from "lucide-react";
import type { MusicTrack } from "../../types/dj";
import { formatDuration } from "../../utils/formatters";

interface MusicQueueProps {
  queue: MusicTrack[];
  queueIndex: number;
  currentTrack: MusicTrack | null;
  isPlaying: boolean;
  onPlayTrack: (track: MusicTrack, index: number) => void;
  onRemoveFromQueue: (index: number) => void;
  onReorderQueue: (fromIndex: number, toIndex: number) => void;
  onClearQueue: () => void;
  onToggleFavorite: (trackId: string) => void;
  isFavorite: (trackId: string) => boolean;
  className?: string;
}

export function MusicQueue({
  queue,
  queueIndex,
  currentTrack,
  isPlaying,
  onPlayTrack,
  onRemoveFromQueue,
  onReorderQueue,
  onClearQueue,
  onToggleFavorite,
  isFavorite,
  className = "",
}: MusicQueueProps) {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  const handleDragStart = useCallback((e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = "move";
    e.currentTarget.style.opacity = "0.5";
  }, []);

  const handleDragEnd = useCallback((e: React.DragEvent) => {
    setDraggedIndex(null);
    e.currentTarget.style.opacity = "1";
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent, targetIndex: number) => {
      e.preventDefault();
      if (draggedIndex !== null && draggedIndex !== targetIndex) {
        onReorderQueue(draggedIndex, targetIndex);
      }
      setDraggedIndex(null);
    },
    [draggedIndex, onReorderQueue]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent, track: MusicTrack, index: number) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onPlayTrack(track, index);
      }
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        onRemoveFromQueue(index);
      }
    },
    [onPlayTrack, onRemoveFromQueue]
  );

  return (
    <div className={`music-queue ${className}`} style={{ display: "flex", flexDirection: "column", height: "100%", background: "rgba(3,7,20,0.6)", borderRadius: 16, border: "1px solid rgba(148,163,184,0.1)", overflow: "hidden" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", borderBottom: "1px solid rgba(148,163,184,0.1)", background: "rgba(148,163,184,0.03)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: "linear-gradient(135deg, var(--gold), #f59e0b)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ListMusic size={18} style={{ color: "#030714" }} />
          </div>
          <div>
            <h3 style={{ margin: "0 0 2px", fontSize: 16, fontWeight: 800, color: "var(--text)" }}>Up Next</h3>
            <p style={{ margin: 0, fontSize: 11, color: "var(--muted)" }}>{queue.length} tracks in queue</p>
          </div>
        </div>
        {queue.length > 0 && (
          <button
            className="icon-btn"
            onClick={onClearQueue}
            aria-label="Clear queue"
            style={{ padding: 8 }}
          >
            <Trash2 size={18} style={{ color: "var(--coral)" }} />
          </button>
        )}
      </div>

      {queue.length === 0 ? (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 40, textAlign: "center" }}>
          <ListMusic size={48} style={{ color: "var(--muted)", opacity: 0.5, marginBottom: 16 }} />
          <h4 style={{ margin: "0 0 8px", fontSize: 18, fontWeight: 700, color: "var(--text)" }}>Queue is Empty</h4>
          <p style={{ margin: 0, fontSize: 13, color: "var(--muted)" }}>Add tracks from the library to build your queue</p>
        </div>
      ) : (
        <div style={{ flex: 1, overflow: "auto", padding: 8 }}>
          {queue.map((track, index) => {
            const isCurrent = index === queueIndex;
            const isFav = isFavorite(track.id);
            const isDragging = draggedIndex === index;

            return (
              <div
                key={track.id}
                draggable={true}
                onDragStart={(e) => handleDragStart(e, index)}
                onDragEnd={handleDragEnd}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, index)}
                className={`queue-item ${isCurrent ? "playing" : ""} ${isDragging ? "dragging" : ""}`}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "10px 12px",
                  borderRadius: 10,
                  background: isCurrent ? "rgba(251,191,36,0.08)" : "transparent",
                  border: "none",
                  color: "var(--text)",
                  fontSize: 13,
                  fontFamily: "inherit",
                  textAlign: "left",
                  cursor: "pointer",
                  transition: "background 0.2s, opacity 0.2s, transform 0.2s",
                  opacity: isDragging ? 0.5 : 1,
                  transform: isDragging ? "scale(1.02)" : "none",
                }}
                onMouseEnter={(e) => {
                  if (!isDragging) e.currentTarget.style.background = isCurrent ? "rgba(251,191,36,0.12)" : "rgba(148,163,184,0.05)";
                }}
                onMouseLeave={(e) => {
                  if (!isDragging) e.currentTarget.style.background = isCurrent ? "rgba(251,191,36,0.08)" : "transparent";
                }}
                onClick={() => onPlayTrack(track, index)}
                onKeyDown={(e) => handleKeyDown(e, track, index)}
                tabIndex={0}
              >
                <div
                  className="drag-handle"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 32,
                    height: 32,
                    color: "var(--muted)",
                    cursor: "grab",
                    opacity: 0.6,
                    flexShrink: 0,
                    userSelect: "none",
                  }}
                >
                  <GripVertical size={16} />
                </div>

                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 28, fontWeight: 700, fontSize: 12, color: isCurrent ? "var(--gold)" : "var(--muted)" }}>
                  {isCurrent && isPlaying ? (
                    <Radio size={14} style={{ color: "var(--gold)", animation: "pulse 1s ease-in-out infinite" }} />
                  ) : isCurrent ? (
                    <PauseCircle size={14} style={{ color: "var(--gold)" }} />
                  ) : (
                    index + 1
                  )}
                </div>

                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 10,
                    background: track.thumbnailUrl
                      ? `url(${track.thumbnailUrl}) center/cover`
                      : "linear-gradient(135deg, var(--emerald), var(--cyan))",
                    flexShrink: 0,
                  }}
                />

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: isCurrent ? 800 : 600, color: isCurrent ? "var(--gold)" : "var(--text)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {track.title}
                  </div>
                  <div style={{ fontSize: 11, color: "var(--muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {track.artist || "Unknown Artist"}
                  </div>
                </div>

                <div style={{ fontSize: 11, color: "var(--muted)", fontVariantNumeric: "tabular-nums", minWidth: 50, textAlign: "right" }}>
                  {formatDuration(track.duration)}
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(track.id);
                    }}
                    className={`icon-btn ${isFav ? "active" : ""}`}
                    style={{ padding: 6 }}
                    aria-label={isFav ? "Remove from favorites" : "Add to favorites"}
                  >
                    <Heart size={16} style={{ fill: isFav ? "currentColor" : "none", color: isFav ? "var(--gold)" : "var(--muted)" }} />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveFromQueue(index);
                    }}
                    className="icon-btn"
                    style={{ padding: 6 }}
                    aria-label="Remove from queue"
                  >
                    <X size={14} style={{ color: "var(--coral)" }} />
                  </button>
                </div>
              </div>
            );
          })}

          <style jsx>{`
            @keyframes pulse {
              0%, 100% { opacity: 1; transform: scale(1); }
              50% { opacity: 0.6; transform: scale(1.1); }
            }
            .queue-item.dragging {
              box-shadow: 0 8px 24px rgba(251,191,36,0.2);
              border: 1px solid var(--gold);
            }
          `}</style>
        </div>
      )}
    </div>
  );
}

// Import Radio for the animation
import { Radio, PauseCircle } from "lucide-react";