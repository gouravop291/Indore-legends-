// DJ Controls Component
// Admin controls for live DJ session: play/pause/next/prev/volume/queue management

import React, { useState, useCallback, useRef, useEffect } from "react";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Volume2,
  VolumeX,
  ListMusic,
  Zap,
  Mic,
  Settings,
  MoreHorizontal,
  Heart,
  Plus,
  Search,
  X,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Monitor,
  Users,
  Trophy,
  Flag,
  Clock,
  Radio,
} from "lucide-react";
import type { DJSession, DJListener, MatchDayInfo, DJMode, DJSessionStatus, MusicTrack } from "../../types/dj";
import { formatDuration } from "../../utils/formatters";

interface DJControlsProps {
  session: DJSession | null;
  isHosting: boolean;
  currentTrack: MusicTrack | null;
  queue: MusicTrack[];
  queueIndex: number;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  shuffle: boolean;
  repeat: "off" | "one" | "all",
  listeners: DJListener[],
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
  onBroadcastPlay: (trackId: string, position: number) => void;
  onBroadcastPause: (position: number) => void;
  onBroadcastSeek: (position: number) => void;
  onBroadcastQueueUpdate: (queue: string[], playlistId?: string | null) => void;
  onBroadcastVolume: (volume: number) => void;
  onEndSession: () => void;
  onAddTrackToQueue: (track: MusicTrack) => void;
  onRemoveFromQueue: (index: number) => void;
  onReorderQueue: (fromIndex: number, toIndex: number) => void;
  onClearQueue: () => void;
  onOpenTrackSelector: () => void;
  className?: string;
}

export function DJControls({
  session,
  isHosting,
  currentTrack,
  queue,
  queueIndex,
  isPlaying,
  currentTime,
  duration,
  volume,
  shuffle,
  repeat,
  listeners,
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
  onBroadcastPlay,
  onBroadcastPause,
  onBroadcastSeek,
  onBroadcastQueueUpdate,
  onBroadcastVolume,
  onEndSession,
  onAddTrackToQueue,
  onRemoveFromQueue,
  onReorderQueue,
  onClearQueue,
  onOpenTrackSelector,
  className = "",
}: DJControlsProps) {
  const [showQueue, setShowQueue] = useState(true);
  const [showListeners, setShowListeners] = useState(false);
  const [volumeHover, setVolumeHover] = useState(false);
  const [showVolumeSlider, setShowVolumeSlider] = useState(false);
  const progressRef = useRef<HTMLDivElement>(null);

  const handleProgressClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const rect = progressRef.current?.getBoundingClientRect();
      if (!rect || duration === 0) return;
      const clickX = e.clientX - rect.left;
      const seekTime = (clickX / rect.width) * duration;
      onSeek(seekTime);
      onBroadcastSeek(seekTime);
    },
    [duration, onSeek, onBroadcastSeek]
  );

  const handleVolumeClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const newVolume = Math.max(0, Math.min(1, clickX / rect.width));
      onSetVolume(newVolume);
      onBroadcastVolume(newVolume);
    },
    [onSetVolume, onBroadcastVolume]
  );

  const handleQueueTrackClick = useCallback(
    (track: MusicTrack, index: number) => {
      if (index === queueIndex) return;
      onBroadcastPlay(track.id, 0);
    },
    [queueIndex, onBroadcastPlay]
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
          onBroadcastSeek(Math.max(0, currentTime - 5));
          break;
        case "ArrowRight":
          e.preventDefault();
          onSeek(Math.min(duration, currentTime + 5));
          onBroadcastSeek(Math.min(duration, currentTime + 5));
          break;
        case "ArrowUp":
          e.preventDefault();
          onSetVolume(Math.min(1, volume + 0.1));
          onBroadcastVolume(Math.min(1, volume + 0.1));
          break;
        case "ArrowDown":
          e.preventDefault();
          onSetVolume(Math.max(0, volume - 0.1));
          onBroadcastVolume(Math.max(0, volume - 0.1));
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
    [currentTime, duration, volume, onTogglePlay, onSeek, onBroadcastSeek, onSetVolume, onBroadcastVolume, onToggleMute, onToggleShuffle, onCycleRepeat, onNext, onPrevious]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className={`dj-controls ${className}`} style={{ display: "flex", flexDirection: "column", height: "100%", gap: 16 }}>
      {/* Main Player Section */}
      <div className="glass-card" style={{ padding: 24, display: "flex", flexDirection: "column", gap: 20 }}>
        {/* Current Track Info */}
        <div style={{ display: "flex", gap: 20, alignItems: "flex-start" }}>
          <div
            style={{
              width: 120,
              height: 120,
              borderRadius: 16,
              background: currentTrack?.thumbnailUrl
                ? `url(${currentTrack.thumbnailUrl}) center/cover`
                : "linear-gradient(135deg, var(--emerald), var(--cyan))",
              flexShrink: 0,
              boxShadow: "0 8px 32px rgba(0,0,0,0.3)",
              position: "relative",
            }}
          >
            {isPlaying && (
              <div
                className="dj-equalizer"
                style={{
                  position: "absolute",
                  inset: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 3,
                  background: "rgba(0,0,0,0.4)",
                  borderRadius: 16,
                }}
              >
                <span style={{ width: 4, height: 24, background: "var(--gold)", borderRadius: 2, animation: "djEq 0.5s ease-in-out infinite" }}></span>
                <span style={{ width: 4, height: 24, background: "var(--gold)", borderRadius: 2, animation: "djEq 0.5s ease-in-out infinite 0.08s" }}></span>
                <span style={{ width: 4, height: 24, background: "var(--gold)", borderRadius: 2, animation: "djEq 0.5s ease-in-out infinite 0.16s" }}></span>
                <span style={{ width: 4, height: 24, background: "var(--gold)", borderRadius: 2, animation: "djEq 0.5s ease-in-out infinite 0.24s" }}></span>
              </div>
            )}
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 8 }}>
              <h2 style={{ margin: 0, fontSize: 24, fontWeight: 900, color: "var(--text)" }}>
                {currentTrack?.title || "No Track Selected"}
              </h2>
              {isPlaying && (
                <Radio size={16} style={{ color: "var(--emerald)", animation: "pulse 1s ease-in-out infinite" }} />
              )}
            </div>
            <p style={{ margin: "0 0 12px", fontSize: 15, color: "var(--muted)" }}>
              {currentTrack?.artist || "Unknown Artist"}
            </p>
            {currentTrack?.album && (
              <span style={{ fontSize: 12, color: "var(--gold)", fontWeight: 600, background: "rgba(251,191,36,0.1)", padding: "4px 10px", borderRadius: 20, display: "inline-flex", alignItems: "center", gap: 6 }}>
                <svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <rect x={2} y={2} width={20} height={20} rx={2} />
                </svg>
                {currentTrack.album}
              </span>
            )}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ textAlign: "right", minWidth: 100 }}>
              <div style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Elapsed</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: "var(--text)", fontVariantNumeric: "tabular-nums" }}>
                {formatDuration(currentTime)}
              </div>
            </div>
            <div style={{ textAlign: "right", minWidth: 100 }}>
              <div style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Total</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: "var(--text)", fontVariantNumeric: "tabular-nums" }}>
                {formatDuration(duration)}
              </div>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div>
          <div
            ref={progressRef}
            className="dj-progress-bar"
            onClick={handleProgressClick}
            style={{
              height: 8,
              borderRadius: 4,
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
                borderRadius: 4,
                background: "linear-gradient(90deg, var(--gold), var(--emerald))",
                boxShadow: "0 0 16px rgba(251,191,36,0.5)",
                transition: "width 0.1s linear",
                position: "relative",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  right: -8,
                  top: "50%",
                  transform: "translateY(-50%)",
                  width: 18,
                  height: 18,
                  borderRadius: "50%",
                  background: "var(--gold)",
                  boxShadow: "0 4px 12px rgba(251,191,36,0.6)",
                  border: "3px solid #030714",
                }}
              />
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8, fontSize: 12, color: "var(--muted)", fontVariantNumeric: "tabular-nums" }}>
            <span>{formatDuration(currentTime)}</span>
            <span>{formatDuration(duration)}</span>
          </div>
        </div>

        {/* Main Controls */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 16, flexWrap: "wrap" }}>
          <button
            className={`dj-control-btn ${shuffle ? "active" : ""}`}
            onClick={onToggleShuffle}
            aria-label="Toggle shuffle"
            style={{
              width: 52,
              height: 52,
              borderRadius: 14,
              background: shuffle ? "rgba(251,191,36,0.2)" : "rgba(148,163,184,0.1)",
              border: shuffle ? "1px solid var(--gold)" : "none",
              color: shuffle ? "var(--gold)" : "var(--text)",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "all 0.2s",
            }}
          >
            <Shuffle size={22} />
          </button>

          <button
            className="dj-control-btn"
            onClick={onPrevious}
            aria-label="Previous track"
            style={{
              width: 56,
              height: 56,
              borderRadius: 16,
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
            <SkipBack size={26} />
          </button>

          <button
            className="dj-control-btn main-play"
            onClick={onTogglePlay}
            aria-label={isPlaying ? "Pause" : "Play"}
            style={{
              width: 72,
              height: 72,
              borderRadius: "50%",
              background: "linear-gradient(135deg, var(--gold), #f59e0b)",
              border: "none",
              color: "#030714",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 12px 40px rgba(251,191,36,0.5)",
              transition: "all 0.2s",
            }}
          >
            {isPlaying ? <Pause size={32} /> : <Play size={32} style={{ marginLeft: 3 }} />}
          </button>

          <button
            className="dj-control-btn"
            onClick={onNext}
            aria-label="Next track"
            style={{
              width: 56,
              height: 56,
              borderRadius: 16,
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
            <SkipForward size={26} />
          </button>

          <button
            className={`dj-control-btn ${repeat !== "off" ? "active" : ""}`}
            onClick={onCycleRepeat}
            aria-label={`Repeat: ${repeat}`}
            style={{
              width: 52,
              height: 52,
              borderRadius: 14,
              background: repeat !== "off" ? "rgba(251,191,36,0.2)" : "rgba(148,163,184,0.1)",
              border: repeat !== "off" ? "1px solid var(--gold)" : "none",
              color: repeat !== "off" ? "var(--gold)" : "var(--text)",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "all 0.2s",
            }}
          >
            <Repeat size={22} />
            {repeat === "one" && <span style={{ fontSize: 10, fontWeight: 900, marginLeft: -8, color: "var(--gold)" }}>1</span>}
          </button>
        </div>

        {/* Volume & Session Controls */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 16, paddingTop: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <button
              className="dj-control-btn"
              onClick={onToggleMute}
              onMouseEnter={() => setVolumeHover(true)}
              onMouseLeave={() => { setVolumeHover(false); setShowVolumeSlider(false); }}
              aria-label={volume === 0 ? "Unmute" : "Mute"}
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: "rgba(148,163,184,0.1)",
                border: "none",
                color: volume === 0 ? "var(--coral)" : volumeHover ? "var(--gold)" : "var(--muted)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transition: "all 0.2s",
              }}
            >
              {volume === 0 ? <VolumeX size={20} /> : volume > 0.5 ? <Volume2 size={20} /> : <Volume2 size={20} />}
            </button>
            <div
              onClick={handleVolumeClick}
              onMouseEnter={() => setShowVolumeSlider(true)}
              onMouseLeave={() => setShowVolumeSlider(false)}
              style={{
                width: showVolumeSlider || volumeHover ? 120 : 0,
                height: 6,
                borderRadius: 3,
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
                  width: `${volume * 100}%`,
                  borderRadius: 3,
                  background: "linear-gradient(90deg, var(--gold), var(--emerald))",
                  transition: "width 0.1s linear",
                }}
              />
            </div>
            <span style={{ fontSize: 13, fontWeight: 700, color: "var(--text)", minWidth: 45, fontVariantNumeric: "tabular-nums" }}>
              {Math.round(volume * 100)}%
            </span>
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <button
              className={`dj-control-btn ${showQueue ? "active" : ""}`}
              onClick={() => setShowQueue(!showQueue)}
              aria-label={showQueue ? "Hide queue" : "Show queue"}
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: showQueue ? "rgba(251,191,36,0.2)" : "rgba(148,163,184,0.1)",
                border: showQueue ? "1px solid var(--gold)" : "none",
                color: showQueue ? "var(--gold)" : "var(--text)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transition: "all 0.2s",
              }}
            >
              <ListMusic size={20} />
            </button>
            <button
              className={`dj-control-btn ${showListeners ? "active" : ""}`}
              onClick={() => setShowListeners(!showListeners)}
              aria-label={showListeners ? "Hide listeners" : "Show listeners"}
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: showListeners ? "rgba(16,185,129,0.2)" : "rgba(148,163,184,0.1)",
                border: showListeners ? "1px solid var(--emerald)" : "none",
                color: showListeners ? "var(--emerald)" : "var(--text)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transition: "all 0.2s",
              }}
            >
              <Users size={20} />
            </button>
            {session && session.status === "live" && (
              <button
                className="dj-control-btn"
                onClick={onEndSession}
                aria-label="End session"
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  background: "rgba(239,68,68,0.2)",
                  border: "1px solid var(--coral)",
                  color: "var(--coral)",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transition: "all 0.2s",
                }}
              >
                <RotateCcw size={20} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Queue & Listeners Panels */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        {/* Queue Panel */}
        <div className="glass-card" style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", borderBottom: "1px solid rgba(148,163,184,0.1)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <ListMusic size={20} style={{ color: "var(--gold)" }} />
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "var(--text)" }}>
                Up Next <span style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>({queue.length})</span>
              </h3>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                className="icon-btn"
                onClick={onOpenTrackSelector}
                aria-label="Add track to queue"
              >
                <Plus size={18} />
              </button>
              <button
                className="icon-btn"
                onClick={onClearQueue}
                aria-label="Clear queue"
                disabled={queue.length === 0}
              >
                <X size={18} style={{ color: "var(--coral)" }} />
              </button>
            </div>
          </div>

          <div style={{ flex: 1, overflow: "auto", padding: 8 }}>
            {queue.length === 0 ? (
              <div style={{ padding: 32, textAlign: "center", color: "var(--muted)" }}>
                <ListMusic size={32} style={{ marginBottom: 12, opacity: 0.5 }} />
                <p>Queue is empty</p>
                <p style={{ fontSize: 12, marginTop: 4 }}>Add tracks from the library</p>
              </div>
            ) : (
              <div style={{ maxHeight: 400 }}>
                {queue.map((track, index) => {
                  const isCurrent = index === queueIndex;
                  return (
                    <button
                      key={track.id}
                      onClick={() => handleQueueTrackClick(track, index)}
                      className={`queue-track ${isCurrent ? "playing" : ""}`}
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
                        transition: "background 0.2s",
                        width: "100%",
                        position: "relative",
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = isCurrent ? "rgba(251,191,36,0.12)" : "rgba(148,163,184,0.05)"}
                      onMouseLeave={(e) => e.currentTarget.style.background = isCurrent ? "rgba(251,191,36,0.08)" : "transparent"}
                    >
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 28, fontWeight: 700, fontSize: 12, color: isCurrent ? "var(--gold)" : "var(--muted)" }}>
                        {isCurrent ? (
                          <Radio size={14} style={{ color: "var(--gold)", animation: "pulse 1s ease-in-out infinite" }} />
                        ) : (
                          index + 1
                        )}
                      </div>
                      <div
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: 8,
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
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveFromQueue(index);
                        }}
                        className="icon-btn"
                        style={{ padding: 6, opacity: 0.7 }}
                        aria-label="Remove from queue"
                      >
                        <X size={14} style={{ color: "var(--coral)" }} />
                      </button>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Listeners Panel */}
        <div className="glass-card" style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", borderBottom: "1px solid rgba(148,163,184,0.1)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <Users size={20} style={{ color: "var(--emerald)" }} />
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "var(--text)" }}>
                Listeners <span style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>({listeners.length})</span>
              </h3>
            </div>
            {session && session.status === "live" && (
              <span
                className="live-indicator"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "4px 12px",
                  borderRadius: 20,
                  background: "rgba(16,185,129,0.15)",
                  color: "var(--emerald)",
                  fontSize: 11,
                  fontWeight: 800,
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                <Radio size={10} style={{ animation: "pulse 1s ease-in-out infinite" }} />
                LIVE
              </span>
            )}
          </div>

          <div style={{ flex: 1, overflow: "auto", padding: 8 }}>
            {listeners.length === 0 ? (
              <div style={{ padding: 32, textAlign: "center", color: "var(--muted)" }}>
                <Users size={32} style={{ marginBottom: 12, opacity: 0.5 }} />
                <p>No listeners connected</p>
                <p style={{ fontSize: 12, marginTop: 4 }}>Start broadcasting to invite listeners</p>
              </div>
            ) : (
              <div>
                {listeners.map((listener) => (
                  <div
                    key={listener.userId}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      padding: "12px",
                      background: "rgba(148,163,184,0.03)",
                      borderRadius: 10,
                      marginBottom: 8,
                    }}
                  >
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: "50%",
                        background: listener.isSynced
                          ? "linear-gradient(135deg, var(--emerald), var(--cyan))"
                          : "linear-gradient(135deg, var(--gold), #f59e0b)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <span style={{ fontSize: 13, fontWeight: 800, color: "#030714" }}>
                        {listener.userName.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 4 }}>
                        <span style={{ fontWeight: 700, fontSize: 14, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {listener.userName}
                        </span>
                        {listener.userId === session?.adminId && (
                          <span style={{ fontSize: 10, fontWeight: 800, color: "var(--gold)", background: "rgba(251,191,36,0.15)", padding: "2px 8px", borderRadius: 20 }}>
                            DJ
                          </span>
                        )}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 11, color: "var(--muted)" }}>
                        <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                          <span style={{ width: 6, height: 6, borderRadius: "50%", background: listener.isSynced ? "var(--emerald)" : "var(--gold)", animation: listener.isSynced ? "none" : "pulse 1.5s ease-in-out infinite" }} />
                          {listener.isSynced ? "Synced" : "Syncing..."}
                        </span>
                        <span>Vol: {Math.round(listener.localVolume * 100)}%</span>
                        <span>Joined: {new Date(listener.joinedAt).toLocaleTimeString()}</span>
                      </div>
                    </div>
                    <div
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: "50%",
                        background: listener.isSynced ? "var(--emerald)" : "var(--gold)",
                        animation: listener.isSynced ? "none" : "pulse 1.5s ease-in-out infinite",
                      }}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}