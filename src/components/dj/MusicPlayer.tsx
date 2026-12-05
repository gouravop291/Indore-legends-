// Music Player Component
// Full-featured player with artwork, waveform visualization, and all controls

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Volume2,
  VolumeX,
  Heart,
  ListMusic,
  Mic,
  Maximize,
  Minimize,
  Settings,
  Loader2,
} from "lucide-react";
import type { MusicTrack } from "../../types/dj";
import { formatDuration } from "../../utils/formatters";

interface MusicPlayerProps {
  track: MusicTrack | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeat: "off" | "one" | "all";
  onPlay: () => void;
  onPause: () => void;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onSetVolume: (volume: number) => void;
  onToggleMute: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onToggleFavorite: () => void;
  onOpenQueue: () => void;
  onOpenLyrics?: () => void;
  isFavorite?: boolean;
  showQueue?: boolean;
  onClose?: () => void;
  className?: string;
}

export function MusicPlayer({
  track,
  isPlaying,
  currentTime,
  duration,
  volume,
  isMuted,
  shuffle,
  repeat,
  onPlay,
  onPause,
  onTogglePlay,
  onSeek,
  onSetVolume,
  onToggleMute,
  onToggleShuffle,
  onCycleRepeat,
  onNext,
  onPrevious,
  onToggleFavorite,
  onOpenQueue,
  onOpenLyrics,
  isFavorite,
  showQueue,
  onClose,
  className = "",
}: MusicPlayerProps) {
  const [volumeHover, setVolumeHover] = useState(false);
  const [showVolumeSlider, setShowVolumeSlider] = useState(false);
  const progressRef = useRef<HTMLDivElement>(null);
  const volumeRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const drawWaveform = () => {
      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      const barWidth = 3;
      const gap = 2;
      const numBars = Math.floor(width / (barWidth + gap));
      const centerY = height / 2;

      for (let i = 0; i < numBars; i++) {
        const hue = (i / numBars) * 60 + 40;
        const saturation = 80;
        const lightness = isPlaying ? 50 + Math.sin(Date.now() / 200 + i * 0.3) * 20 : 30;

        const barHeight = isPlaying
          ? (Math.sin(Date.now() / 300 + i * 0.5) * 0.5 + 0.5) * height * 0.8
          : height * 0.15;

        const x = i * (barWidth + gap);
        const y = centerY - barHeight / 2;

        ctx.fillStyle = `hsl(${hue}, ${saturation}%, ${lightness}%)`;
        ctx.fillRect(x, y, barWidth, barHeight);
      }

      if (isPlaying) {
        animationRef.current = requestAnimationFrame(drawWaveform);
      }
    };

    drawWaveform();
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [isPlaying]);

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
    (e: React.KeyboardEvent) => {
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
        case "s":
          onToggleShuffle();
          break;
        case "r":
          onCycleRepeat();
          break;
        case "n":
          onNext();
          break;
        case "p":
          onPrevious();
          break;
      }
    },
    [currentTime, duration, volume, onTogglePlay, onSeek, onSetVolume, onToggleMute, onToggleShuffle, onCycleRepeat, onNext, onPrevious]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  if (!track) {
    return (
      <div className={`music-player empty ${className}`} style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 400 }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 40 }}>
          <div
            style={{
              width: 120,
              height: 120,
              borderRadius: 24,
              background: "linear-gradient(135deg, rgba(148,163,184,0.1), rgba(148,163,184,0.05))",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 24,
            }}
          >
            <svg width={60} height={60} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} style={{ color: "var(--muted)", opacity: 0.5 }}>
              <path d="M12 3v18M12 3l8 8M12 3l-8 8" />
            </svg>
          </div>
          <h3 style={{ margin: "0 0 8px", fontSize: 22, fontWeight: 800, color: "var(--text)" }}>No Track Playing</h3>
          <p style={{ margin: 0, fontSize: 14, color: "var(--muted)" }}>Select a track from the library or queue to start playing</p>
        </div>
        <div className="player-controls glass-card" style={{ padding: "16px 24px", display: "flex", alignItems: "center", justifyContent: "center", gap: 24 }}>
          <button className="control-btn disabled" onClick={onPrevious} disabled><SkipBack size={24} /></button>
          <button className="control-btn main disabled" onClick={onTogglePlay} disabled><Play size={32} /></button>
          <button className="control-btn disabled" onClick={onNext} disabled><SkipForward size={24} /></button>
        </div>
      </div>
    );
  }

  return (
    <div className={`music-player ${className}`} style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 400 }} onKeyDown={handleKeyDown} tabIndex={0}>
      <div className="player-artwork-section" style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "32px 24px", position: "relative" }}>
        <div className="artwork-container" style={{ position: "relative", width: 280, height: 280, maxWidth: "80vw" }}>
          {track.thumbnailUrl ? (
            <img
              src={track.thumbnailUrl}
              alt={track.title}
              style={{
                width: "100%",
                height: "100%",
                borderRadius: 20,
                objectFit: "cover",
                boxShadow: "0 20px 60px rgba(0,0,0,0.4), 0 0 0 1px rgba(251,191,36,0.1)",
                transition: "transform 0.3s ease, box-shadow 0.3s ease",
              }}
            />
          ) : (
            <div
              style={{
                width: "100%",
                height: "100%",
                borderRadius: 20,
                background: "linear-gradient(135deg, var(--emerald), var(--cyan))",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 20px 60px rgba(16,185,129,0.3), 0 0 0 1px rgba(251,191,36,0.1)",
              }}
            >
              <svg width={80} height={80} viewBox="0 0 24 24" fill="none" stroke="#030714" strokeWidth={1.5}>
                <path d="M12 3v18M12 3l8 8M12 3l-8 8" />
              </svg>
            </div>
          )}

          {isPlaying && (
            <div className="playing-ring" style={{ position: "absolute", inset: -8, borderRadius: 28, border: "2px solid var(--gold)", opacity: 0.6, animation: "pulseRing 2s ease-out infinite" }}>
              <style jsx>{`
                @keyframes pulseRing {
                  0% { transform: scale(1); opacity: 0.6; }
                  100% { transform: scale(1.15); opacity: 0; }
                }
              `}</style>
            </div>
          )}

          <canvas
            ref={canvasRef}
            className="waveform-canvas"
            style={{
              position: "absolute",
              bottom: -50,
              left: "50%",
              transform: "translateX(-50%)",
              width: 280,
              height: 60,
              pointerEvents: "none",
            }}
            width={280}
            height={60}
          />
        </div>

        <div className="track-info" style={{ marginTop: 70, textAlign: "center", width: "100%", maxWidth: 400 }}>
          <h2 style={{ margin: "0 0 4px", fontSize: 26, fontWeight: 900, color: "var(--text)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {track.title}
          </h2>
          <p style={{ margin: "0 0 12px", fontSize: 16, color: "var(--muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {track.artist || "Unknown Artist"}
          </p>
          {track.album && (
            <p style={{ margin: 0, fontSize: 13, color: "var(--gold)", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 6 }}>
              <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <rect x={2} y={2} width={20} height={20} rx={2} />
              </svg>
              {track.album}
            </p>
          )}
        </div>
      </div>

      <div className="player-progress-section glass-card" style={{ padding: "16px 24px", margin: "0 16px 16px" }}>
        <div
          ref={progressRef}
          className="progress-bar"
          onClick={handleProgressClick}
          style={{
            height: 6,
            borderRadius: 3,
            background: "rgba(148,163,184,0.15)",
            cursor: "pointer",
            position: "relative",
            overflow: "hidden",
          }}
        >
          <div
            className="progress-fill"
            style={{
              height: "100%",
              width: `${progress}%`,
              borderRadius: 3,
              background: "linear-gradient(90deg, var(--gold), var(--emerald))",
              boxShadow: "0 0 12px rgba(251,191,36,0.5)",
              transition: "width 0.1s linear",
              position: "relative",
            }}
          >
            <div
              className="progress-handle"
              style={{
                position: "absolute",
                right: -6,
                top: "50%",
                transform: "translateY(-50%)",
                width: 14,
                height: 14,
                borderRadius: "50%",
                background: "var(--gold)",
                boxShadow: "0 2px 8px rgba(251,191,36,0.5)",
                opacity: 0,
                transition: "opacity 0.2s",
              }}
            />
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8, fontSize: 12, color: "var(--muted)", fontVariantNumeric: "tabular-nums" }}>
          <span>{formatDuration(currentTime)}</span>
          <span>{formatDuration(duration)}</span>
        </div>
      </div>

      <div className="player-controls glass-card" style={{ padding: "16px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 16 }}>
        <div className="control-group" style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button
            className={`control-icon-btn ${shuffle ? "active" : ""}`}
            onClick={onToggleShuffle}
            aria-label="Toggle shuffle"
            style={{
              padding: 8,
              borderRadius: 10,
              background: shuffle ? "rgba(251,191,36,0.2)" : "transparent",
              border: "none",
              color: shuffle ? "var(--gold)" : "var(--muted)",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "all 0.2s",
            }}
          >
            <Shuffle size={20} />
          </button>
          <button
            className="control-btn"
            onClick={onPrevious}
            aria-label="Previous track"
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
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
            <SkipBack size={22} />
          </button>
        </div>

        <div className="main-controls" style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <button
            className="control-btn"
            onClick={onPrevious}
            aria-label="Previous"
            style={{
              width: 52,
              height: 52,
              borderRadius: 14,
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
            <SkipBack size={24} />
          </button>
          <button
            className="control-btn main-play"
            onClick={onTogglePlay}
            aria-label={isPlaying ? "Pause" : "Play"}
            style={{
              width: 64,
              height: 64,
              borderRadius: "50%",
              background: "linear-gradient(135deg, var(--gold), #f59e0b)",
              border: "none",
              color: "#030714",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 8px 32px rgba(251,191,36,0.4)",
              transition: "all 0.2s",
            }}
          >
            {isPlaying ? <Pause size={28} /> : <Play size={28} style={{ marginLeft: 2 }} />}
          </button>
          <button
            className="control-btn"
            onClick={onNext}
            aria-label="Next"
            style={{
              width: 52,
              height: 52,
              borderRadius: 14,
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
            <SkipForward size={24} />
          </button>
        </div>

        <div className="control-group" style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button
            className="control-btn"
            onClick={onNext}
            aria-label="Next track"
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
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
            <SkipForward size={22} />
          </button>
          <button
            className={`control-icon-btn ${repeat !== "off" ? "active" : ""}`}
            onClick={onCycleRepeat}
            aria-label={`Repeat: ${repeat}`}
            style={{
              padding: 8,
              borderRadius: 10,
              background: repeat !== "off" ? "rgba(251,191,36,0.2)" : "transparent",
              border: "none",
              color: repeat !== "off" ? "var(--gold)" : "var(--muted)",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "all 0.2s",
            }}
          >
            <Repeat size={20} />
            {repeat === "one" && <span style={{ fontSize: 9, fontWeight: 900, marginLeft: -8, color: "var(--gold)" }}>1</span>}
          </button>
        </div>
      </div>

      <div className="player-secondary-controls glass-card" style={{ padding: "12px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 16, margin: "0 16px 16px" }}>
        <div className="left-controls" style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button
            className={`control-icon-btn ${isFavorite ? "active" : ""}`}
            onClick={onToggleFavorite}
            aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
            style={{
              padding: 10,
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
            <Heart size={20} style={{ fill: isFavorite ? "currentColor" : "none" }} />
          </button>
          <button
            className="control-icon-btn"
            onClick={onOpenQueue}
            aria-label="Open queue"
            style={{
              padding: 10,
              borderRadius: 10,
              background: showQueue ? "rgba(251,191,36,0.2)" : "rgba(148,163,184,0.1)",
              border: "none",
              color: showQueue ? "var(--gold)" : "var(--muted)",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "all 0.2s",
            }}
          >
            <ListMusic size={20} />
          </button>
          {onOpenLyrics && (
            <button
              className="control-icon-btn"
              onClick={onOpenLyrics}
              aria-label="Open lyrics"
              style={{
                padding: 10,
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
              <Mic size={20} />
            </button>
          )}
        </div>

        <div className="volume-control" style={{ display: "flex", alignItems: "center", gap: 10, position: "relative" }}>
          <button
            className="control-icon-btn"
            onClick={onToggleMute}
            aria-label={isMuted ? "Unmute" : "Mute"}
            onMouseEnter={() => setVolumeHover(true)}
            onMouseLeave={() => setVolumeHover(false), setShowVolumeSlider(false)}
            style={{
              padding: 10,
              borderRadius: 10,
              background: "rgba(148,163,184,0.1)",
              border: "none",
              color: isMuted ? "var(--coral)" : volumeHover ? "var(--gold)" : "var(--muted)",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "all 0.2s",
            }}
          >
            {isMuted ? <VolumeX size={20} /> : volume > 0.5 ? <Volume2 size={20} /> : <Volume2 size={20} />}
          </button>
          <div
            ref={volumeRef}
            className="volume-slider"
            onClick={handleVolumeClick}
            onMouseEnter={() => setShowVolumeSlider(true)}
            onMouseLeave={() => setShowVolumeSlider(false)}
            style={{
              width: showVolumeSlider || volumeHover ? 100 : 0,
              height: 4,
              borderRadius: 2,
              background: "rgba(148,163,184,0.15)",
              overflow: "hidden",
              position: "relative",
              opacity: showVolumeSlider || volumeHover ? 1 : 0,
              transform: showVolumeSlider || volumeHover ? "translateX(0)" : "translateX(-10px)",
              transition: "all 0.2s ease",
              pointerEvents: showVolumeSlider || volumeHover ? "auto" : "none",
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

        <div className="right-controls" style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {onClose && (
            <button
              className="control-icon-btn"
              onClick={onClose}
              aria-label="Minimize player"
              style={{
                padding: 10,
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
              <Minimize size={20} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}