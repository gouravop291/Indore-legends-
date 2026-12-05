// DJ Dashboard Component
// Main DJ page integrating all sections

import React, { useState, useEffect, useCallback, useRef } from "react";
import { Tabs, TabList, Tab, TabPanel } from "react-tabs";
import { Music, ListMusic, Radio, Users, Heart, Settings, Zap, Trophy, Flag, Plus, Search, ChevronDown, ChevronUp } from "lucide-react";
import type { MusicTrack, Playlist, DJSession, DJListener, MatchDayInfo, DJMode, DJSessionStatus } from "../../types/dj";
import { getStoredTracks, saveTracks } from "../../services/googleDriveService";
import { getStoredPlaylists, savePlaylists, getPlaylistTracks } from "../../services/musicService";
import { listActiveDJessions, subscribeToActiveSessions } from "../../services/djRealtimeService";
import { useMusicPlayer } from "../../hooks/useMusicPlayer";
import { useDJSync } from "../../hooks/useDJSync";
import { GoogleDriveConnect } from "./GoogleDriveConnect";
import { MusicLibrary } from "./MusicLibrary";
import { PlaylistManager } from "./PlaylistManager";
import { MusicPlayer } from "./MusicPlayer";
import { MiniPlayer } from "./MiniPlayer";
import { LiveDJRoom } from "./LiveDJRoom";
import { DJControls } from "./DJControls";
import { MusicQueue } from "./MusicQueue";
import { formatDuration } from "../../utils/formatters";
import { PERMANENT_ADMIN_IDS } from "../../constants/app";

interface DJDashboardProps {
  userId: string;
  userName: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  className?: string;
}

export function DJDashboard({
  userId,
  userName,
  clientId,
  clientSecret,
  redirectUri,
  className = "",
}: DJDashboardProps) {
  const isAdmin = PERMANENT_ADMIN_IDS.includes(userId);

  const [activeTab, setActiveTab] = useState(0);
  const [tracks, setTracks] = useState<MusicTrack[]>(() => getStoredTracks());
  const [playlists, setPlaylists] = useState<Playlist[]>(() => getStoredPlaylists());
  const [showFullPlayer, setShowFullPlayer] = useState(false);
  const [showMiniPlayer, setShowMiniPlayer] = useState(false);
  const [sessions, setSessions] = useState<DJSession[]>([]);

  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    shuffle,
    repeat,
    queue,
    queueIndex,
    history,
    favorites,
    recentlyPlayed,
    settings: playerSettings,
    playTrack,
    play,
    pause,
    togglePlay,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    nextTrack,
    previousTrack,
    setQueue,
    addToQueue,
    removeFromQueue,
    reorderQueue,
    clearQueue,
    toggleFavorite,
    isTrackFavorite,
    updateSettings,
    audioRef,
  } = useMusicPlayer(tracks);

  const {
    activeSessions,
    currentSession,
    isHosting,
    isJoined,
    listeners,
    syncState,
    localVolume,
    drift,
    startSession,
    joinSession,
    leaveCurrentSession,
    endSession,
    broadcastPlay,
    broadcastPause,
    broadcastSeek,
    broadcastQueueUpdate,
    broadcastVolume,
    updateLocalVolume,
    syncToServerPosition,
    requestSync,
    loadActiveSessions,
  } = useDJSync({
    userId,
    userName,
    isAdmin,
    onSessionUpdate: (session) => {
      if (session) {
        setTracks(session.queue.map((id) => tracks.find((t) => t.id === id)).filter(Boolean) as MusicTrack[]);
      }
    },
  });

  useEffect(() => {
    loadActiveSessions();
  }, [loadActiveSessions]);

  useEffect(() => {
    const unsubscribe = subscribeToActiveSessions(setSessions);
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (isHosting && currentSession) {
      const queueIds = queue.map((t) => t.id);
      if (JSON.stringify(queueIds) !== JSON.stringify(currentSession.queue)) {
        broadcastQueueUpdate(queueIds, currentSession.playlistId);
      }
    }
  }, [queue, isHosting, currentSession, broadcastQueueUpdate]);

  const handlePlayTrack = useCallback(
    (track: MusicTrack, queueTracks?: MusicTrack[], startIndex = 0) => {
      const tracksToPlay = queueTracks || queue;
      const index = queueTracks ? queueTracks.findIndex((t) => t.id === track.id) : startIndex;
      playTrack(track, tracksToPlay, index);
      if (isHosting && currentSession) {
        broadcastPlay(track.id, 0);
      }
    },
    [playTrack, queue, isHosting, currentSession, broadcastPlay]
  );

  const handleAddToQueue = useCallback(
    (track: MusicTrack) => {
      addToQueue(track);
    },
    [addToQueue]
  );

  const handleAddTracksToQueue = useCallback(
    (tracks: MusicTrack[]) => {
      tracks.forEach((t) => addToQueue(t));
    },
    [addToQueue]
  );

  const handlePlayPause = useCallback(() => {
    togglePlay();
    if (isHosting && currentSession) {
      if (isPlaying) {
        broadcastPause(currentTime);
      } else {
        broadcastPlay(currentTrack?.id || "", currentTime);
      }
    }
  }, [togglePlay, isPlaying, currentTime, currentTrack, isHosting, currentSession, broadcastPlay, broadcastPause]);

  const handleSeek = useCallback(
    (time: number) => {
      seek(time);
      if (isHosting && currentSession) {
        broadcastSeek(time);
      }
    },
    [seek, isHosting, currentSession, broadcastSeek]
  );

  const handleSetVolume = useCallback(
    (vol: number) => {
      setVolume(vol);
      updateLocalVolume(vol);
      if (isHosting && currentSession) {
        broadcastVolume(vol);
      }
    },
    [setVolume, updateLocalVolume, isHosting, currentSession, broadcastVolume]
  );

  const handleNext = useCallback(() => {
    nextTrack();
    if (isHosting && currentSession && currentTrack) {
      const nextIndex = queueIndex + 1;
      if (nextIndex < queue.length) {
        broadcastPlay(queue[nextIndex].id, 0);
      }
    }
  }, [nextTrack, isHosting, currentSession, currentTrack, queue, queueIndex, broadcastPlay]);

  const handlePrevious = useCallback(() => {
    previousTrack();
    if (isHosting && currentSession && currentTrack) {
      const prevIndex = queueIndex - 1;
      if (prevIndex >= 0) {
        broadcastPlay(queue[prevIndex].id, 0);
      }
    }
  }, [previousTrack, isHosting, currentSession, currentTrack, queue, queueIndex, broadcastPlay]);

  const handleOpenFullPlayer = useCallback(() => {
    setShowFullPlayer(true);
    setShowMiniPlayer(false);
  }, []);

  const handleCloseFullPlayer = useCallback(() => {
    setShowFullPlayer(false);
    setShowMiniPlayer(true);
  }, []);

  const handleSyncLibrary = useCallback(
    async (result: any) => {
      setTracks(result.tracks);
      saveTracks(result.tracks);
    },
    []
  );

  const handlePlayPlaylist = useCallback(
    (playlist: Playlist, playlistTracks: MusicTrack[]) => {
      setQueue(playlistTracks, 0);
    },
    [setQueue]
  );

  return (
    <div className={`dj-dashboard ${className}`} style={{ height: "100vh", display: "flex", flexDirection: "column", background: "var(--bg-deep)" }}>
      {/* Tab Navigation */}
      <div className="dj-tabs glass-card" style={{ position: "sticky", top: 0, zIndex: 100, borderBottom: "1px solid rgba(148,163,184,0.1)" }}>
        <Tabs selectedIndex={activeTab} onSelect={setActiveTab} className="dj-tabs-root">
          <TabList className="dj-tab-list" style={{ display: "flex", gap: 4, padding: "8px 16px", overflowX: "auto" }}>
            <Tab className="dj-tab" style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 16px", borderRadius: 12, background: "transparent", border: "none", color: "var(--muted)", fontSize: 13, fontWeight: 700, fontFamily: "inherit", cursor: "pointer", transition: "all 0.2s", whiteSpace: "nowrap" }}>
              <Music size={18} />
              Library
            </Tab>
            <Tab className="dj-tab" style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 16px", borderRadius: 12, background: "transparent", border: "none", color: "var(--muted)", fontSize: 13, fontWeight: 700, fontFamily: "inherit", cursor: "pointer", transition: "all 0.2s", whiteSpace: "nowrap" }}>
              <ListMusic size={18} />
              Playlists
            </Tab>
            <Tab className="dj-tab" style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 16px", borderRadius: 12, background: "transparent", border: "none", color: "var(--muted)", fontSize: 13, fontWeight: 700, fontFamily: "inherit", cursor: "pointer", transition: "all 0.2s", whiteSpace: "nowrap" }}>
              <Radio size={18} />
              Live DJ
            </Tab>
            {isAdmin && (
              <Tab className="dj-tab" style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 16px", borderRadius: 12, background: "transparent", border: "none", color: "var(--muted)", fontSize: 13, fontWeight: 700, fontFamily: "inherit", cursor: "pointer", transition: "all 0.2s", whiteSpace: "nowrap" }}>
                <Zap size={18} />
                Controls
              </Tab>
            )}
            <Tab className="dj-tab" style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 16px", borderRadius: 12, background: "transparent", border: "none", color: "var(--muted)", fontSize: 13, fontWeight: 700, fontFamily: "inherit", cursor: "pointer", transition: "all 0.2s", whiteSpace: "nowrap" }}>
              <Heart size={18} />
              Queue
            </Tab>
          </TabList>

          <div className="dj-tab-panels" style={{ flex: 1, overflow: "auto" }}>
            {/* Library Tab */}
            <TabPanel className="dj-tab-panel" style={{ padding: 16, height: "calc(100vh - 80px)", overflow: "auto" }}>
              <GoogleDriveConnect
                clientId={clientId}
                clientSecret={clientSecret}
                redirectUri={redirectUri}
                onSyncComplete={handleSyncLibrary}
                adminMode={isAdmin}
              />
              <MusicLibrary
                tracks={tracks}
                onPlayTrack={handlePlayTrack}
                onAddToQueue={handleAddToQueue}
                onToggleFavorite={toggleFavorite}
                isFavorite={isTrackFavorite}
                currentTrackId={currentTrack?.id || null}
                isPlaying={isPlaying}
              />
            </TabPanel>

            {/* Playlists Tab */}
            <TabPanel className="dj-tab-panel" style={{ padding: 16, height: "calc(100vh - 80px)", overflow: "auto" }}>
              <PlaylistManager
                allTracks={tracks}
                onPlayPlaylist={handlePlayPlaylist}
                onAddToQueue={handleAddTracksToQueue}
              />
            </TabPanel>

            {/* Live DJ Tab */}
            <TabPanel className="dj-tab-panel" style={{ padding: 16, height: "calc(100vh - 80px)", overflow: "auto" }}>
              <LiveDJRoom
                sessions={sessions}
                currentSession={currentSession}
                isHosting={isHosting}
                isJoined={isJoined}
                listeners={listeners}
                syncState={syncState}
                localVolume={localVolume}
                drift={drift}
                onStartSession={startSession}
                onJoinSession={joinSession}
                onLeaveSession={leaveCurrentSession}
                onEndSession={endSession}
                onRequestSync={requestSync}
                onUpdateLocalVolume={updateLocalVolume}
                currentTrack={currentTrack ? { title: currentTrack.title, artist: currentTrack.artist, thumbnailUrl: currentTrack.thumbnailUrl } : null}
              />
            </TabPanel>

            {/* Controls Tab (Admin Only) */}
            {isAdmin && (
              <TabPanel className="dj-tab-panel" style={{ padding: 16, height: "calc(100vh - 80px)", overflow: "auto" }}>
                <DJControls
                  session={currentSession}
                  isHosting={isHosting}
                  currentTrack={currentTrack}
                  queue={queue}
                  queueIndex={queueIndex}
                  isPlaying={isPlaying}
                  currentTime={currentTime}
                  duration={duration}
                  volume={volume}
                  shuffle={shuffle}
                  repeat={repeat}
                  listeners={listeners}
                  onPlay={play}
                  onPause={pause}
                  onTogglePlay={handlePlayPause}
                  onSeek={handleSeek}
                  onSetVolume={handleSetVolume}
                  onToggleMute={toggleMute}
                  onToggleShuffle={toggleShuffle}
                  onCycleRepeat={cycleRepeat}
                  onNext={handleNext}
                  onPrevious={handlePrevious}
                  onBroadcastPlay={broadcastPlay}
                  onBroadcastPause={broadcastPause}
                  onBroadcastSeek={broadcastSeek}
                  onBroadcastQueueUpdate={broadcastQueueUpdate}
                  onBroadcastVolume={broadcastVolume}
                  onEndSession={endSession}
                  onAddTrackToQueue={handleAddToQueue}
                  onRemoveFromQueue={removeFromQueue}
                  onReorderQueue={reorderQueue}
                  onClearQueue={clearQueue}
                  onOpenTrackSelector={() => setActiveTab(0)}
                />
              </TabPanel>
            )}

            {/* Queue Tab */}
            <TabPanel className="dj-tab-panel" style={{ padding: 16, height: "calc(100vh - 80px)", overflow: "auto" }}>
              <MusicQueue
                queue={queue}
                queueIndex={queueIndex}
                currentTrack={currentTrack}
                isPlaying={isPlaying}
                onPlayTrack={handlePlayTrack}
                onRemoveFromQueue={removeFromQueue}
                onReorderQueue={reorderQueue}
                onClearQueue={clearQueue}
                onToggleFavorite={toggleFavorite}
                isFavorite={isTrackFavorite}
              />
            </TabPanel>
          </div>
        </Tabs>
      </div>

      {/* Full Screen Player Modal */}
      {showFullPlayer && currentTrack && (
        <div className="modal-backdrop" onClick={handleCloseFullPlayer}>
          <div className="modal-box full-player-modal" style={{ maxWidth: 520, width: "95vw", maxHeight: "95vh", margin: "auto", display: "flex", flexDirection: "column" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", borderBottom: "1px solid rgba(148,163,184,0.15)" }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900, color: "var(--text)" }}>Now Playing</h3>
              <button className="icon-btn" onClick={handleCloseFullPlayer}>
                <ChevronDown size={24} />
              </button>
            </div>
            <MusicPlayer
              track={currentTrack}
              isPlaying={isPlaying}
              currentTime={currentTime}
              duration={duration}
              volume={volume}
              isMuted={isMuted}
              shuffle={shuffle}
              repeat={repeat}
              onPlay={play}
              onPause={pause}
              onTogglePlay={handlePlayPause}
              onSeek={handleSeek}
              onSetVolume={handleSetVolume}
              onToggleMute={toggleMute}
              onToggleShuffle={toggleShuffle}
              onCycleRepeat={cycleRepeat}
              onNext={handleNext}
              onPrevious={handlePrevious}
              onToggleFavorite={() => toggleFavorite(currentTrack.id)}
              onOpenQueue={() => { setActiveTab(4); handleCloseFullPlayer(); }}
              isFavorite={isTrackFavorite(currentTrack.id)}
              showQueue={false}
              onClose={handleCloseFullPlayer}
            />
          </div>
        </div>
      )}

      {/* Mini Player */}
      {showMiniPlayer && currentTrack && (
        <MiniPlayer
          track={currentTrack}
          isPlaying={isPlaying}
          currentTime={currentTime}
          duration={duration}
          volume={volume}
          isMuted={isMuted}
          isFavorite={isTrackFavorite(currentTrack.id)}
          onPlay={play}
          onPause={pause}
          onTogglePlay={handlePlayPause}
          onSeek={handleSeek}
          onSetVolume={handleSetVolume}
          onToggleMute={toggleMute}
          onPrevious={handlePrevious}
          onNext={handleNext}
          onToggleFavorite={() => toggleFavorite(currentTrack.id)}
          onOpenFullPlayer={handleOpenFullPlayer}
          onClose={() => setShowMiniPlayer(false)}
          onToggleExpand={handleOpenFullPlayer}
        />
      )}

      {currentTrack && !showFullPlayer && !showMiniPlayer && (
        <button
          className="mini-player-trigger"
          onClick={() => setShowMiniPlayer(true)}
          style={{
            position: "fixed",
            bottom: 20,
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 9998,
            padding: "10px 16px",
            borderRadius: 50,
            background: "rgba(3,7,20,0.95)",
            backdropFilter: "blur(20px) saturate(180%)",
            border: "1px solid rgba(251,191,36,0.2)",
            boxShadow: "0 8px 32px rgba(0,0,0,0.4), 0 0 0 1px rgba(251,191,36,0.1)",
            display: "flex",
            alignItems: "center",
            gap: 10,
            cursor: "pointer",
            color: "var(--text)",
            fontSize: 13,
            fontWeight: 600,
            fontFamily: "inherit",
            transition: "all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)",
          }}
        >
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: currentTrack.thumbnailUrl
                ? `url(${currentTrack.thumbnailUrl}) center/cover`
                : "linear-gradient(135deg, var(--emerald), var(--cyan))",
              flexShrink: 0,
            }}
          />
          <span style={{ maxWidth: 200, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {currentTrack.title}
          </span>
          <span style={{ fontSize: 11, color: "var(--muted)", fontVariantNumeric: "tabular-nums" }}>
            {formatDuration(currentTime)} / {formatDuration(duration)}
          </span>
          {isPlaying ? <Radio size={12} style={{ color: "var(--gold)", animation: "pulse 1s ease-in-out infinite" }} /> : null}
        </button>
      )}

      <style jsx>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.6; transform: scale(1.1); }
        }
      `}</style>
    </div>
  );
}