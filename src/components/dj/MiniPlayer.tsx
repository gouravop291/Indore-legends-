// Mini Player Component
// Floating persistent mini-player that stays visible across tabs

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Play, Pause, SkipBack, SkipForward, Heart, X, ChevronUp, ChevronDown, Volume2, VolumeX, ListMusic } from "lucide-react";
import type { MusicTrack } from "../../types/dj";
import { formatDuration } from "../../utils/formatters";

interface MiniPlayerProps {
  track: MusicTrack | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean,
  isFavorite: boolean,
  onPlay: () => void;
  onPause: () => void;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onSetVolume: (volume: number) => void;
  onToggleMute: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onToggleFavorite: () => void;
  onOpenFullPlayer: () => void;
  onClose: () => void;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
  className?: string;
}

export function MiniPlayer({
  track,
  isPlaying,
  currentTime,
  duration,
  volume,
  isMuted,
  isFavorite,
  onPlay,
  onPause,
  onTogglePlay,
  onSeek,
  onSetVolume,
  onToggleMute,
  onPrevious,
  onNext,
  onToggleFavorite,
  onOpenFullPlayer,
  onClose,
  isExpanded = false,
  onToggleExpand,
  className = "",
}: MiniPlayerProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [showVolume, setShowVolume] = useState(false);
  const progressRef = useRef<HTMLDivElement>(null);
  const volumeRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  const handleProgressClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const rect = progressRef.current?.getBoundingClientRect();
      if (!rect || duration === 0) return;
      const clickX = e.clientX - rect.left;
      const seekTime = (clickX / rect.width) * duration;
      onSeek(seekTime);
    },
    [duration, onSeek]
  );

  const handleVolumeClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const rect = volumeRef.current?.getBoundingClientRect();
      if (!rect) return;
      const clickX = e.clientX - rect.left;
      const newVolume = Math.max(0, Math.min(1, clickX / rect.width));
      onSetVolume(newVolume);
    },
    [onSetVolume]
  );

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      switch (e.key) {
        case " ":
        case "k":
          e.preventDefault();
          onTogglePlay();
          break;
        case "ArrowLeft":
          e.preventDefault();
          onSeek(Math.max(0, currentTime - 5));
          break;
        case "ArrowRight":
          e.preventDefault();
          onSeek(Math.min(duration, currentTime + 5));
          break;
        case "ArrowUp":
          e.preventDefault();
          onSetVolume(Math.min(1, volume + 0.1));
          break;
        case "ArrowDown":
          e.preventDefault();
          onSetVolume(Math.max(0, volume - 0.1));
          break;
        case "m":
          onToggleMute();
          break;
      }
    },
    [currentTime, duration, volume, onTogglePlay, onSeek, onSetVolume, onToggleMute]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  if (!track) return null;

  return (
    <div
      ref={containerRef}
      className={`mini-player ${isExpanded ? "expanded" : ""} ${className}`}
      style={{
        position: "fixed",
        bottom: 20,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 9999,
        transition: "all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)",
        pointerEvents: "auto",
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false), setShowVolume(false)}
    >
      <div
        className="mini-player-card glass-card"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: isExpanded ? "12px 16px" : "10px 14px",
          borderRadius: isExpanded ? 16 : 50,
          background: "rgba(3,7,20,0.95)",
          backdropFilter: "blur(20px) saturate(180%)",
          border: "1px solid rgba(251,191,36,0.2)",
          boxShadow: "0 8px 32px rgba(0,0,0,0.4), 0 0 0 1px rgba(251,191,36,0.1)",
          minWidth: isExpanded ? 480 : 0,
          maxWidth: isExpanded ? 600 : 0,
          overflow: "hidden",
        }}
      >
        <button
          onClick={onOpenFullPlayer}
          style={{
            width: isExpanded ? 56 : 44,
            height: isExpanded ? 56 : 44,
            borderRadius: isExpanded ? 12 : "50%",
            background: track.thumbnailUrl
              ? `url(${track.thumbnailUrl}) center/cover`
              : "linear-gradient(135deg, var(--emerald), var(--cyan))",
            border: "none",
            cursor: "pointer",
            flexShrink: 0,
            position: "relative",
            overflow: "hidden",
            boxShadow: "0 4px 16px rgba(0,0,0,0.3)",
          }}
          aria-label="Open full player"
        >
          {isPlaying && (
            <div
              className="mini-equalizer"
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 2,
                background: "rgba(0,0,0,0.3)",
              }}
            >
              <span style={{ width: 3, height: 16, background: "var(--gold)", borderRadius: 2, animation: "miniEq 0.6s ease-in-out infinite" }}></span>
              <span style={{ width: 3, height: 16, background: "var(--gold)", borderRadius: 2, animation: "miniEq 0.6s ease-in-out infinite 0.1s" }}></span>
              <span style={{ width: 3, height: 16, background: "var(--gold)", borderRadius: 2, animation: "miniEq 0.6s ease-in-out infinite 0.2s" }}></span>
              <style jsx>{`
                @keyframes miniEq {
                  0%, 100% { height: 20%; }
                  50% { height: 100%; }
                }
              `}</style>
            </div>
          )}
        </button>

        <div className="track-info" style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: isExpanded ? 4 : 2 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span
              style={{
                fontWeight: 800,
                fontSize: isExpanded ? 15 : 13,
                color: "var(--text)",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                maxWidth: isExpanded ? 300 : 180,
              }}
            >
              {track.title}
            </span>
            {track.artist && (
              <span
                style={{
                  fontSize: isExpanded ? 12 : 11,
                  color: "var(--muted)",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  maxWidth: isExpanded ? 200 : 120,
                }}
              >
                {track.artist}
              </span>
            )}
          </div>

          {isExpanded && (
            <div
              ref={progressRef}
              className="mini-progress"
              onClick={handleProgressClick}
              style={{
                height: 4,
                borderRadius: 2,
                background: "rgba(148,163,184,0.15)",
                cursor: "pointer",
                position: "relative",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${progress}%`,
                  borderRadius: 2,
                  background: "linear-gradient(90deg, var(--gold), var(--emerald))",
                  transition: "width 0.1s linear",
                }}
              />
            </div>
          )}
        </div>

        <div className="controls" style={{ display: "flex", alignItems: "center", gap: isExpanded ? 8 : 4 }}>
          {isExpanded && (
            <>
              <button
                className="mini-control-btn"
                onClick={onPrevious}
                aria-label="Previous"
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  background: "rgba(148,163,184,0.1)",
                  border: "none",
                  color: "var(--text)",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transition: "all 0.2s",
                }}
              >
                <SkipBack size={18} />
              </button>
              <button
                className="mini-control-btn main"
                onClick={onTogglePlay}
                aria-label={isPlaying ? "Pause" : "Play"}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: "50%",
                  background: "linear-gradient(135deg, var(--gold), #f59e0b)",
                  border: "none",
                  color: "#030714",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: "0 4px 16px rgba(251,191,36,0.4)",
                  transition: "all 0.2s",
                }}
              >
                {isPlaying ? <Pause size={20} /> : <Play size={20} style={{ marginLeft: 2 }} />}
              </button>
              <button
                className="mini-control-btn"
                onClick={onNext}
                aria-label="Next"
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  background: "rgba(148,163,184,0.1)",
                  border: "none",
                  color: "var(--text)",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transition: "all 0.2s",
                }}
              >
                <SkipForward size={18} />
              </button>
            </>
          )}

          {!isExpanded && (
            <button
              className="mini-control-btn main"
              onClick={onTogglePlay}
              aria-label={isPlaying ? "Pause" : "Play"}
              style={{
                width: 32,
                height: 32,
                borderRadius: "50%",
                background: "linear-gradient(135deg, var(--gold), #f59e0b)",
                border: "none",
                color: "#030714",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 2px 8px rgba(251,191,36,0.4)",
                transition: "all 0.2s",
              }}
            >
              {isPlaying ? <Pause size={14} /> : <Play size={14} style={{ marginLeft: 1 }} />}
            </button>
          )}

          <div className="volume-control" style={{ position: "relative", display: "flex", alignItems: "center" }}>
            <button
              className="mini-control-btn"
              onClick={onToggleMute}
              onMouseEnter={() => setShowVolume(true)}
              onMouseLeave={() => setShowVolume(false)}
              aria-label={isMuted ? "Unmute" : "Mute"}
              style={{
                width: 32,
                height: 32,
                borderRadius: 10,
                background: "rgba(148,163,184,0.1)",
                border: "none",
                color: isMuted ? "var(--coral)" : "var(--muted)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transition: "all 0.2s",
              }}
            >
              {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
            <div
              ref={volumeRef}
              onClick={handleVolumeClick}
              onMouseEnter={() => setShowVolume(true)}
              onMouseLeave={() => setShowVolume(false)}
              style={{
                position: "absolute",
                bottom: "100%",
                right: 0,
                marginBottom: 8,
                width: showVolume ? 80 : 0,
                height: 4,
                borderRadius: 2,
                background: "rgba(148,163,184,0.15)",
                overflow: "hidden",
                opacity: showVolume ? 1 : 0,
                transform: showVolume ? "translateY(0)" : "translateY(4px)",
                transition: "all 0.2s ease",
                pointerEvents: showVolume ? "auto" : "none",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${(isMuted ? 0 : volume) * 100}%`,
                  borderRadius: 2,
                  background: "linear-gradient(90deg, var(--gold), var(--emerald))",
                  transition: "width 0.1s linear",
                }}
              />
            </div>
          </div>

          {isExpanded && (
            <>
              <button
                className={`mini-control-btn ${isFavorite ? "active" : ""}`}
                onClick={onToggleFavorite}
                aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  background: isFavorite ? "rgba(251,191,36,0.2)" : "rgba(148,163,184,0.1)",
                  border: "none",
                  color: isFavorite ? "var(--gold)" : "var(--muted)",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transition: "all 0.2s",
                }}
              >
                <Heart size={16} style={{ fill: isFavorite ? "currentColor" : "none" }} />
              </button>
              <button
                className="mini-control-btn"
                onClick={onOpenFullPlayer}
                aria-label="Open full player"
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  background: "rgba(148,163,184,0.1)",
                  border: "none",
                  color: "var(--muted)",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transition: "all 0.2s",
                }}
              >
                <ListMusic size={16} />
              </button>
            </>
          )}

          {onToggleExpand && (
            <button
              className="mini-control-btn"
              onClick={onToggleExpand}
              aria-label={isExpanded ? "Collapse" : "Expand"}
              style={{
                width: 32,
                height: 32,
                borderRadius: 10,
                background: "rgba(148,163,184,0.1)",
                border: "none",
                color: "var(--muted)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transition: "all 0.2s",
              }}
            >
              {isExpanded ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
            </button>
          )}

          <button
            className="mini-control-btn"
            onClick={onClose}
            aria-label="Close mini player"
            style={{
              width: 32,
              height: 32,
              borderRadius: 10,
              background: "rgba(239,68,68,0.15)",
              border: "none",
              color: "var(--coral)",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "all 0.2s",
            }}
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {!isExpanded && (
        <div
          className="mini-player-tab"
          onClick={() => onToggleExpand?.()}
          style={{
            position: "absolute",
            bottom: "100%",
            left: "50%",
            transform: "translateX(-50%)",
            marginBottom: 8,
            padding: "6px 14px",
            borderRadius: 20,
            background: "rgba(3,7,20,0.95)",
            backdropFilter: "blur(20px) saturate(180%)",
            border: "1px solid rgba(251,191,36,0.2)",
            boxShadow: "0 -4px 16px rgba(0,0,0,0.3)",
            display: "flex",
            alignItems: "center",
            gap: 8,
            cursor: "pointer",
            whiteSpace: "nowrap",
          }}
        >
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              background: track.thumbnailUrl
                ? `url(${track.thumbnailUrl}) center/cover`
                : "linear-gradient(135deg, var(--emerald), var(--cyan))",
              flexShrink: 0,
            }}
          />
          <span style={{ fontWeight: 700, fontSize: 12, color: "var(--text)", maxWidth: 150, overflow: "hidden", textOverflow: "ellipsis" }}>
            {track.title}
          </span>
          <span style={{ fontSize: 10, color: "var(--muted)" }}>{formatDuration(currentTime)} / {formatDuration(duration)}</span>
          {isPlaying ? (
            <span style={{ color: "var(--gold)", fontSize: 10 }}>LIVE</span>
          ) : (
            <span style={{ color: "var(--muted)", fontSize: 10 }}>PAUSED</span>
          )}
        </div>
      )}
    </div>
  );
}