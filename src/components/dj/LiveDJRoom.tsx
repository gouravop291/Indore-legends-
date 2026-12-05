// Live DJ Room Component
// Shows session status, listener count, and join live functionality

import React, { useState, useEffect, useCallback } from "react";
import {
  Radio,
  Users,
  Music,
  Zap,
  Shield,
  Clock,
  ArrowRight,
  RotateCcw,
  Wifi,
  WifiOff,
  Trophy,
  Flag,
  Volume2,
  Mic,
  Send,
  MessageSquare,
  Smile,
  Heart,
  Settings,
  MoreHorizontal,
  Loader2,
  CheckCircle,
  AlertCircle,
  X,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import type { DJSession, DJListener, MatchDayInfo, DJMode, DJSessionStatus } from "../../types/dj";
import { formatDuration } from "../../utils/formatters";

interface LiveDJRoomProps {
  sessions: DJSession[];
  currentSession: DJSession | null;
  isHosting: boolean;
  isJoined: boolean;
  listeners: DJListener[];
  syncState: {
    sessionId: string | null;
    trackId: string | null;
    position: number;
    isPlaying: boolean;
    serverTimestamp: number;
    volume: number;
    queue: string[];
    playlistId: string | null;
    listeners: number;
  };
  localVolume: number;
  drift: number;
  onStartSession: (mode: DJMode, matchDayInfo?: MatchDayInfo) => Promise<void>;
  onJoinSession: (sessionId: string) => Promise<void>;
  onLeaveSession: () => void;
  onEndSession: () => void;
  onRequestSync: () => void;
  onUpdateLocalVolume: (volume: number) => void;
  currentTrack?: { title: string; artist?: string; thumbnailUrl?: string } | null;
  className?: string;
}

export function LiveDJRoom({
  sessions,
  currentSession,
  isHosting,
  isJoined,
  listeners,
  syncState,
  localVolume,
  drift,
  onStartSession,
  onJoinSession,
  onLeaveSession,
  onEndSession,
  onRequestSync,
  onUpdateLocalVolume,
  currentTrack,
  className = "",
}: LiveDJRoomProps) {
  const [showSessions, setShowSessions] = useState(false);
  const [showListeners, setShowListeners] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [sessionType, setSessionType] = useState<DJMode>("everyone");
  const [matchDayInfo, setMatchDayInfo] = useState<Partial<MatchDayInfo>>({
    matchTitle: "",
    teamA: "",
    teamB: "",
    sessionType: "pre_match",
  });

  const getStatusColor = (status: DJSessionStatus) => {
    switch (status) {
      case "live":
        return "var(--emerald)";
      case "waiting":
        return "var(--gold)";
      case "ended":
        return "var(--muted)";
      default:
        return "var(--muted)";
    }
  };

  const getStatusIcon = (status: DJSessionStatus) => {
    switch (status) {
      case "live":
        return <Radio size={12} style={{ animation: "pulse 1.5s ease-in-out infinite" }} />;
      case "waiting":
        return <Clock size={12} />;
      case "ended":
        return <RotateCcw size={12} />;
      default:
        return <Clock size={12} />;
    }
  };

  const formatListenerCount = (count: number) => {
    if (count >= 1000) return (count / 1000).toFixed(1) + "k";
    return count.toString();
  };

  const handleStartEveryone = async () => {
    await onStartSession("everyone");
  };

  const handleStartMatchDay = async () => {
    if (!matchDayInfo.matchTitle || !matchDayInfo.teamA || !matchDayInfo.teamB) {
      alert("Please fill in all match details");
      return;
    }
    await onStartSession("matchday", matchDayInfo as MatchDayInfo);
  };

  const handleJoin = async (sessionId: string) => {
    await onJoinSession(sessionId);
    setShowSessions(false);
  };

  const getSessionModeLabel = (mode: DJMode) => {
    return mode === "everyone" ? "Everyone" : "Match Day";
  };

  const getSessionModeIcon = (mode: DJMode) => {
    return mode === "everyone" ? <Users size={14} /> : <Trophy size={14} />;
  };

  if (!isHosting && !isJoined && sessions.length === 0) {
    return (
      <div className={`live-dj-room ${className}`} style={{ height: "100%", display: "flex", flexDirection: "column" }}>
        <div className="glass-card" style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 40 }}>
          <div
            style={{
              width: 100,
              height: 100,
              borderRadius: 24,
              background: "linear-gradient(135deg, rgba(251,191,36,0.15), rgba(16,185,129,0.15))",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 24,
              border: "1px solid rgba(251,191,36,0.2)",
            }}
          >
            <Radio size={48} style={{ color: "var(--gold)" }} />
          </div>
          <h2 style={{ margin: "0 0 8px", fontSize: 28, fontWeight: 900, color: "var(--text)" }}>Live DJ Room</h2>
          <p style={{ margin: "0 0 32px", fontSize: 15, color: "var(--muted)", textAlign: "center", maxWidth: 320 }}>
            No active sessions. Start a new broadcast or wait for an admin to go live.
          </p>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap", justifyContent: "center" }}>
            <button className="hype-btn" onClick={handleStartEveryone} style={{ padding: "16px 32px", fontSize: 15 }}>
              <Users size={20} style={{ marginRight: 10 }} />
              Start Everyone Session
            </button>
            <button className="hype-btn" onClick={() => { setSessionType("matchday"); setExpanded(true); }} style={{ padding: "16px 32px", fontSize: 15 }}>
              <Trophy size={20} style={{ marginRight: 10 }} />
              Start Match Day Session
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`live-dj-room ${className}`} style={{ height: "100%", display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Current Session / Active Sessions */}
      <div className="glass-card" style={{ padding: expanded ? 24 : 16, transition: "all 0.3s ease" }}>
        {isHosting && currentSession ? (
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 16, marginBottom: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 14,
                    background: currentSession.status === "live"
                      ? "linear-gradient(135deg, var(--emerald), var(--cyan))"
                      : "linear-gradient(135deg, var(--gold), #f59e0b)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    boxShadow: currentSession.status === "live"
                      ? "0 8px 24px rgba(16,185,129,0.4)"
                      : "0 8px 24px rgba(251,191,36,0.4)",
                  }}
                >
                  {currentSession.status === "live" ? (
                    <Radio size={24} style={{ color: "#030714", animation: "pulse 1.5s ease-in-out infinite" }} />
                  ) : (
                    <Clock size={24} style={{ color: "#030714" }} />
                  )}
                </div>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <h3 style={{ margin: 0, fontSize: 20, fontWeight: 900, color: "var(--text)" }}>
                      {currentSession.mode === "matchday" ? "Match Day Live" : "Everyone Session"}
                    </h3>
                    <span
                      className="status-badge"
                      style={{
                        padding: "4px 12px",
                        borderRadius: 20,
                        fontSize: 11,
                        fontWeight: 800,
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                        background: `${getStatusColor(currentSession.status)}20`,
                        color: getStatusColor(currentSession.status),
                        border: `1px solid ${getStatusColor(currentSession.status)}40`,
                      }}
                    >
                      {getStatusIcon(currentSession.status)}
                      {currentSession.status}
                    </span>
                    {currentSession.mode === "matchday" && currentSession.matchDayInfo && (
                      <span style={{ fontSize: 11, color: "var(--gold)", fontWeight: 700, background: "rgba(251,191,36,0.15)", padding: "2px 8px", borderRadius: 6 }}>
                        {currentSession.matchDayInfo.teamA} vs {currentSession.matchDayInfo.teamB}
                      </span>
                    )}
                  </div>
                  <div style={{ marginTop: 4, fontSize: 13, color: "var(--muted)" }}>
                    Started by {currentSession.adminName} · {formatDuration(Math.floor((Date.now() - currentSession.startedAt) / 1000))} ago
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  className="icon-btn"
                  onClick={() => setExpanded(!expanded)}
                  aria-label={expanded ? "Collapse" : "Expand"}
                >
                  {expanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                </button>
                {currentSession.status === "waiting" && (
                  <button className="hype-btn" onClick={() => {}} style={{ padding: "10px 20px" }}>
                    <Radio size={16} style={{ marginRight: 8, animation: "pulse 1.5s ease-in-out infinite" }} />
                    Go Live
                  </button>
                )}
                {currentSession.status === "live" && (
                  <button className="hype-btn" onClick={onEndSession} style={{ padding: "10px 20px", background: "rgba(239,68,68,0.2)", borderColor: "var(--coral)" }}>
                    <RotateCcw size={16} style={{ marginRight: 8 }} />
                    End Session
                  </button>
                )}
              </div>
            </div>

            {expanded && (
              <div style={{ borderTop: "1px solid rgba(148,163,184,0.1)", paddingTop: 16, display: "flex", flexDirection: "column", gap: 16 }}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12 }}>
                  <div className="stat-card" style={{ padding: 12, background: "rgba(148,163,184,0.05)", borderRadius: 10, textAlign: "center" }}>
                    <div style={{ fontSize: 28, fontWeight: 900, color: "var(--gold)" }}>{formatListenerCount(syncState.listeners)}</div>
                    <div style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Listeners</div>
                  </div>
                  <div className="stat-card" style={{ padding: 12, background: "rgba(148,163,184,0.05)", borderRadius: 10, textAlign: "center" }}>
                    <div style={{ fontSize: 28, fontWeight: 900, color: "var(--emerald)" }}>{currentSession.queue.length}</div>
                    <div style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Queue Length</div>
                  </div>
                  <div className="stat-card" style={{ padding: 12, background: "rgba(148,163,184,0.05)", borderRadius: 10, textAlign: "center" }}>
                    <div style={{ fontSize: 28, fontWeight: 900, color: "var(--cyan)" }}>{Math.abs(drift).toFixed(1)}s</div>
                    <div style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Drift</div>
                  </div>
                  <div className="stat-card" style={{ padding: 12, background: "rgba(148,163,184,0.05)", borderRadius: 10, textAlign: "center" }}>
                    <div style={{ fontSize: 28, fontWeight: 900, color: drift === 0 ? "var(--emerald)" : "var(--gold)" }}>
                      {Math.round((1 - Math.min(Math.abs(drift) / 5, 1)) * 100)}%
                    </div>
                    <div style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Sync Health</div>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <label style={{ fontSize: 12, color: "var(--muted)" }}>Master Volume:</label>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={syncState.volume}
                      onChange={(e) => onUpdateLocalVolume(parseFloat(e.target.value))}
                      style={{
                        flex: 1,
                        maxWidth: 200,
                        accentColor: "var(--gold)",
                        height: 6,
                      }}
                    />
                    <span style={{ fontSize: 13, fontVariantNumeric: "tabular-nums", color: "var(--text)", minWidth: 40 }}>
                      {Math.round(syncState.volume * 100)}%
                    </span>
                  </div>
                  <button className="ghost-pill" onClick={onRequestSync} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <RotateCcw size={16} />
                    Force Sync
                  </button>
                </div>

                {listeners.length > 0 && (
                  <div>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                      <h4 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: "var(--text)" }}>Connected Listeners</h4>
                      <button
                        className="icon-btn"
                        onClick={() => setShowListeners(!showListeners)}
                        aria-label={showListeners ? "Hide listeners" : "Show listeners"}
                      >
                        {showListeners ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                      </button>
                    </div>
                    {showListeners && (
                      <div style={{ maxHeight: 200, overflow: "auto" }}>
                        {listeners.map((listener) => (
                          <div
                            key={listener.userId}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 12,
                              padding: "10px 12px",
                              background: "rgba(148,163,184,0.03)",
                              borderRadius: 8,
                              marginBottom: 6,
                            }}
                          >
                            <div
                              style={{
                                width: 32,
                                height: 32,
                                borderRadius: "50%",
                                background: listener.isSynced
                                  ? "linear-gradient(135deg, var(--emerald), var(--cyan))"
                                  : "linear-gradient(135deg, var(--gold), #f59e0b)",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                              }}
                            >
                              <span style={{ fontSize: 11, fontWeight: 800, color: "#030714" }}>
                                {listener.userName.charAt(0).toUpperCase()}
                              </span>
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontWeight: 600, fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                {listener.userName} {listener.userId === currentSession.adminId && "(DJ)"}
                              </div>
                              <div style={{ fontSize: 11, color: "var(--muted)", display: "flex", gap: 12 }}>
                                <span>{listener.isSynced ? "Synced" : "Syncing..."}</span>
                                <span>Vol: {Math.round(listener.localVolume * 100)}%</span>
                              </div>
                            </div>
                            <div
                              style={{
                                width: 8,
                                height: 8,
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
                )}
              </div>
            )}
          </div>
        ) : isJoined && currentSession ? (
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 14,
                    background: currentSession.status === "live"
                      ? "linear-gradient(135deg, var(--emerald), var(--cyan))"
                      : "linear-gradient(135deg, var(--gold), #f59e0b)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {currentSession.status === "live" ? (
                    <Radio size={24} style={{ color: "#030714", animation: "pulse 1.5s ease-in-out infinite" }} />
                  ) : (
                    <Clock size={24} style={{ color: "#030714" }} />
                  )}
                </div>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <h3 style={{ margin: 0, fontSize: 20, fontWeight: 900, color: "var(--text)" }}>
                      {currentSession.mode === "matchday" ? "Match Day Live" : "Everyone Session"}
                    </h3>
                    <span
                      className="status-badge"
                      style={{
                        padding: "4px 12px",
                        borderRadius: 20,
                        fontSize: 11,
                        fontWeight: 800,
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                        background: `${getStatusColor(currentSession.status)}20`,
                        color: getStatusColor(currentSession.status),
                        border: `1px solid ${getStatusColor(currentSession.status)}40`,
                      }}
                    >
                      {getStatusIcon(currentSession.status)}
                      {currentSession.status}
                    </span>
                    {currentSession.mode === "matchday" && currentSession.matchDayInfo && (
                      <span style={{ fontSize: 11, color: "var(--gold)", fontWeight: 700, background: "rgba(251,191,36,0.15)", padding: "2px 8px", borderRadius: 6 }}>
                        {currentSession.matchDayInfo.teamA} vs {currentSession.matchDayInfo.teamB}
                      </span>
                    )}
                  </div>
                  <div style={{ marginTop: 4, fontSize: 13, color: "var(--muted)" }}>
                    Hosted by {currentSession.adminName} · {formatListenerCount(syncState.listeners)} listeners
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button className="ghost-pill" onClick={onLeaveSession} style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 16px" }}>
                  <X size={16} />
                  Leave
                </button>
                <button className="ghost-pill" onClick={onRequestSync} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <RotateCcw size={16} />
                  Resync
                </button>
              </div>
            </div>

            {expanded && (
              <div style={{ borderTop: "1px solid rgba(148,163,184,0.1)", paddingTop: 16 }}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12 }}>
                  <div className="stat-card" style={{ padding: 12, background: "rgba(148,163,184,0.05)", borderRadius: 10, textAlign: "center" }}>
                    <div style={{ fontSize: 28, fontWeight: 900, color: "var(--gold)" }}>{formatListenerCount(syncState.listeners)}</div>
                    <div style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Listeners</div>
                  </div>
                  <div className="stat-card" style={{ padding: 12, background: "rgba(148,163,184,0.05)", borderRadius: 10, textAlign: "center" }}>
                    <div style={{ fontSize: 28, fontWeight: 900, color: "var(--cyan)" }}>{Math.abs(drift).toFixed(1)}s</div>
                    <div style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Drift</div>
                  </div>
                  <div className="stat-card" style={{ padding: 12, background: "rgba(148,163,184,0.05)", borderRadius: 10, textAlign: "center" }}>
                    <div style={{ fontSize: 28, fontWeight: 900, color: drift === 0 ? "var(--emerald)" : "var(--gold)" }}>
                      {Math.round((1 - Math.min(Math.abs(drift) / 5, 1)) * 100)}%
                    </div>
                    <div style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Sync Health</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: 20, fontWeight: 900, color: "var(--text)" }}>Available Sessions</h3>
              <button
                className={`icon-btn ${showSessions ? "active" : ""}`}
                onClick={() => setShowSessions(!showSessions)}
                aria-label={showSessions ? "Hide sessions" : "Show sessions"}
              >
                {showSessions ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
              </button>
            </div>
            {showSessions && sessions.length > 0 && (
              <div style={{ maxHeight: 300, overflow: "auto" }}>
                {sessions.map((session) => (
                  <button
                    key={session.id}
                    onClick={() => handleJoin(session.id)}
                    style={{
                      width: "100%",
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      padding: 16,
                      background: "rgba(148,163,184,0.03)",
                      border: "1px solid rgba(148,163,184,0.1)",
                      borderRadius: 12,
                      marginBottom: 8,
                      cursor: "pointer",
                      textAlign: "left",
                      transition: "all 0.2s",
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(148,163,184,0.08)")}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(148,163,184,0.03)")}
                  >
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 12,
                        background:
                          session.status === "live"
                            ? "linear-gradient(135deg, var(--emerald), var(--cyan))"
                            : "linear-gradient(135deg, var(--gold), #f59e0b)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      {session.status === "live" ? (
                        <Radio size={20} style={{ color: "#030714", animation: "pulse 1.5s ease-in-out infinite" }} />
                      ) : (
                        <Clock size={20} style={{ color: "#030714" }} />
                      )}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 4 }}>
                        <span style={{ fontWeight: 700, fontSize: 14, color: "var(--text)" }}>
                          {session.mode === "matchday" ? "Match Day" : "Everyone"}
                        </span>
                        <span
                          style={{
                            padding: "2px 8px",
                            borderRadius: 10,
                            fontSize: 10,
                            fontWeight: 700,
                            textTransform: "uppercase",
                            background: `${getStatusColor(session.status)}20`,
                            color: getStatusColor(session.status),
                          }}
                        >
                          {session.status}
                        </span>
                        {session.mode === "matchday" && session.matchDayInfo && (
                          <span style={{ fontSize: 10, color: "var(--gold)", fontWeight: 700 }}>
                            {session.matchDayInfo.teamA} vs {session.matchDayInfo.teamB}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 12, color: "var(--muted)" }}>
                        Host: {session.adminName} · {session.listeners.length} listeners
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <span style={{ fontSize: 13, fontWeight: 700, color: "var(--gold)" }}>JOIN</span>
                      <ArrowRight size={16} style={{ marginLeft: 4, color: "var(--gold)" }} />
                    </div>
                  </button>
                ))}
              </div>
            )}
            {showSessions && sessions.length === 0 && (
              <div style={{ padding: 32, textAlign: "center", color: "var(--muted)" }}>
                <Radio size={32} style={{ marginBottom: 12, opacity: 0.5 }} />
                <p>No active sessions available</p>
              </div>
            )}
          </div>
        )}

        {/* Start New Session (Admin Only) */}
        {(!isHosting && !isJoined) && (
          <div style={{ borderTop: "1px solid rgba(148,163,184,0.1)", paddingTop: 16, marginTop: 8 }}>
            <h4 style={{ margin: "0 0 16px", fontSize: 16, fontWeight: 800, color: "var(--text)" }}>Start New Session</h4>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <button className="hype-btn" onClick={handleStartEveryone} style={{ flex: 1, minWidth: 180, padding: "14px 24px" }}>
                <Users size={18} style={{ marginRight: 8 }} />
                Everyone Session
              </button>
              <button
                className="hype-btn"
                onClick={() => { setSessionType("matchday"); setExpanded(true); }}
                style={{ flex: 1, minWidth: 180, padding: "14px 24px" }}
              >
                <Trophy size={18} style={{ marginRight: 8 }} />
                Match Day Session
              </button>
            </div>

            {sessionType === "matchday" && expanded && (
              <div style={{ marginTop: 16, padding: 16, background: "rgba(148,163,184,0.05)", borderRadius: 12 }}>
                <h5 style={{ margin: "0 0 16px", fontSize: 14, fontWeight: 800, color: "var(--text)" }}>Match Day Details</h5>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
                  <input
                    type="text"
                    placeholder="Match Title (e.g., IPL Final 2026)"
                    value={matchDayInfo.matchTitle}
                    onChange={(e) => setMatchDayInfo({ ...matchDayInfo, matchTitle: e.target.value })}
                    style={{
                      padding: "12px 16px",
                      borderRadius: 10,
                      border: "1px solid rgba(148,163,184,0.2)",
                      background: "rgba(5,8,22,0.8)",
                      color: "var(--text)",
                      fontSize: 14,
                      fontFamily: "inherit",
                    }}
                  />
                  <input
                    type="text"
                    placeholder="Team A"
                    value={matchDayInfo.teamA}
                    onChange={(e) => setMatchDayInfo({ ...matchDayInfo, teamA: e.target.value })}
                    style={{
                      padding: "12px 16px",
                      borderRadius: 10,
                      border: "1px solid rgba(148,163,184,0.2)",
                      background: "rgba(5,8,22,0.8)",
                      color: "var(--text)",
                      fontSize: 14,
                      fontFamily: "inherit",
                    }}
                  />
                  <input
                    type="text"
                    placeholder="Team B"
                    value={matchDayInfo.teamB}
                    onChange={(e) => setMatchDayInfo({ ...matchDayInfo, teamB: e.target.value })}
                    style={{
                      padding: "12px 16px",
                      borderRadius: 10,
                      border: "1px solid rgba(148,163,184,0.2)",
                      background: "rgba(5,8,22,0.8)",
                      color: "var(--text)",
                      fontSize: 14,
                      fontFamily: "inherit",
                    }}
                  />
                  <select
                    value={matchDayInfo.sessionType}
                    onChange={(e) => setMatchDayInfo({ ...matchDayInfo, sessionType: e.target.value as MatchDayInfo["sessionType"] })}
                    style={{
                      padding: "12px 16px",
                      borderRadius: 10,
                      border: "1px solid rgba(148,163,184,0.2)",
                      background: "rgba(5,8,22,0.8)",
                      color: "var(--text)",
                      fontSize: 14,
                      fontFamily: "inherit",
                    }}
                  >
                    <option value="pre_match">Pre-Match</option>
                    <option value="innings_break">Innings Break</option>
                    <option value="post_match">Post-Match</option>
                    <option value="celebration">Celebration</option>
                  </select>
                </div>
                <button className="hype-btn" onClick={handleStartMatchDay} style={{ marginTop: 16, width: "100%", padding: "14px" }}>
                  <Radio size={18} style={{ marginRight: 8, animation: "pulse 1.5s ease-in-out infinite" }} />
                  Start Match Day Broadcast
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Now Playing Info for Listeners */}
      {isJoined && currentTrack && (
        <div className="glass-card" style={{ padding: 16, display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 14,
              background: currentTrack.thumbnailUrl
                ? `url(${currentTrack.thumbnailUrl}) center/cover`
                : "linear-gradient(135deg, var(--emerald), var(--cyan))",
              flexShrink: 0,
              boxShadow: "0 4px 16px rgba(0,0,0,0.3)",
            }}
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: 15, color: "var(--text)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {currentTrack.title}
            </div>
            <div style={{ fontSize: 12, color: "var(--muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {currentTrack.artist || "Unknown Artist"}
            </div>
          </div>
          <div style={{ textAlign: "right", minWidth: 80 }}>
            <div style={{ fontSize: 11, color: "var(--gold)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
              {syncState.isPlaying ? "LIVE" : "PAUSED"}
            </div>
            <div style={{ fontSize: 12, color: "var(--muted)", fontVariantNumeric: "tabular-nums" }}>
              {formatDuration(syncState.position)} / {formatDuration(0)}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}