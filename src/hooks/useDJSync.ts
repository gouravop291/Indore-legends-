// useDJSync Hook
// Handles real-time DJ session synchronization for live broadcasting

import { useState, useEffect, useCallback, useRef } from "react";
import type { DJSession, DJListener, DJSyncState, MatchDayInfo, DJMode, DJSessionStatus } from "../types/dj";
import {
  createDJSession,
  updateDJSession,
  deleteDJSession,
  getDJSession,
  listActiveDJessions,
  addListenerToSession,
  removeListenerFromSession,
  updateListenerSync,
  subscribeToDJSession,
  subscribeToActiveSessions,
  generateSessionId,
  createDJListener,
} from "../services/djRealtimeService";

interface UseDJSyncOptions {
  userId: string;
  userName: string;
  isAdmin: boolean;
  onSessionUpdate?: (session: DJSession | null) => void;
  onError?: (error: string) => void;
}

export function useDJSync({
  userId,
  userName,
  isAdmin,
  onSessionUpdate,
  onError,
}: UseDJSyncOptions) {
  const [activeSessions, setActiveSessions] = useState<DJSession[]>([]);
  const [currentSession, setCurrentSession] = useState<DJSession | null>(null);
  const [isHosting, setIsHosting] = useState(false);
  const [isJoined, setIsJoined] = useState(false);
  const [listeners, setListeners] = useState<DJListener[]>([]);
  const [syncState, setSyncState] = useState<DJSyncState>({
    sessionId: null,
    trackId: null,
    position: 0,
    isPlaying: false,
    serverTimestamp: 0,
    volume: 1,
    queue: [],
    playlistId: null,
    listeners: 0,
  });
  const [localVolume, setLocalVolume] = useState(1);
  const [isSyncing, setIsSyncing] = useState(false);
  const [drift, setDrift] = useState(0);

  const sessionSubRef = useRef<(() => void) | null>(null);
  const sessionsSubRef = useRef<(() => void) | null>(null);
  const driftCheckIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const listenerRef = useRef<DJListener | null>(null);

  useEffect(() => {
    const listener = createDJListener(userId, userName, localVolume);
    listenerRef.current = listener;
    loadActiveSessions();
    return () => {
      leaveCurrentSession();
      sessionSubRef.current?.();
      sessionsSubRef.current?.();
      driftCheckIntervalRef.current && clearInterval(driftCheckIntervalRef.current);
    };
  }, [userId, userName]);

  const loadActiveSessions = useCallback(async () => {
    try {
      const sessions = await listActiveDJessions();
      setActiveSessions(sessions);
    } catch (err) {
      onError?.(err instanceof Error ? err.message : "Failed to load sessions");
    }
  }, [onError]);

  useEffect(() => {
    sessionsSubRef.current = subscribeToActiveSessions(
      (sessions) => setActiveSessions(sessions),
      onError
    );
    return () => sessionsSubRef.current?.();
  }, [onError]);

  const startSession = useCallback(
    async (
      mode: DJMode,
      matchDayInfo?: MatchDayInfo
    ): Promise<DJSession | null> => {
      if (!isAdmin) {
        onError?.("Only admins can start DJ sessions");
        return null;
      }

      setIsSyncing(true);
      try {
        const sessionId = generateSessionId();
        const session: Omit<DJSession, "id"> = {
          mode,
          adminId: userId,
          adminName: userName,
          status: "waiting",
          currentTrackId: null,
          playbackPosition: 0,
          isPlaying: false,
          playlistId: null,
          queue: [],
          volume: 1,
          startedAt: Date.now(),
          listeners: [],
          matchDayInfo,
        };

        const created = await createDJSession(session);
        if (created) {
          setIsHosting(true);
          setCurrentSession(created);
          setIsJoined(true);
          joinSessionInternal(created.id);
        }
        return created;
      } catch (err) {
        onError?.(err instanceof Error ? err.message : "Failed to start session");
        return null;
      } finally {
        setIsSyncing(false);
      }
    },
    [isAdmin, userId, userName, onError]
  );

  const joinSession = useCallback(
    async (sessionId: string): Promise<boolean> => {
      setIsSyncing(true);
      try {
        const session = await getDJSession(sessionId);
        if (!session) {
          onError?.("Session not found");
          return false;
        }

        if (session.status === "ended") {
          onError?.("This session has ended");
          return false;
        }

        setCurrentSession(session);
        setIsJoined(true);
        joinSessionInternal(sessionId);
        return true;
      } catch (err) {
        onError?.(err instanceof Error ? err.message : "Failed to join session");
        return false;
      } finally {
        setIsSyncing(false);
      }
    },
    [onError]
  );

  const joinSessionInternal = useCallback(
    (sessionId: string) => {
      const listener = listenerRef.current;
      if (!listener) return;

      addListenerToSession(sessionId, listener);

      sessionSubRef.current = subscribeToDJSession(
        sessionId,
        (session) => {
          if (session) {
            setCurrentSession(session);
            setListeners(session.listeners);
            updateSyncState(session);
            onSessionUpdate?.(session);
          } else {
            leaveCurrentSession();
          }
        },
        onError
      );
    },
    [onError, onSessionUpdate]
  );

  const leaveCurrentSession = useCallback(async () => {
    if (currentSession) {
      if (isHosting) {
        await endSession();
      } else {
        await removeListenerFromSession(currentSession.id, userId);
      }
    }
    sessionSubRef.current?.();
    sessionSubRef.current = null;
    setCurrentSession(null);
    setIsJoined(false);
    setIsHosting(false);
    setListeners([]);
    setSyncState({
      sessionId: null,
      trackId: null,
      position: 0,
      isPlaying: false,
      serverTimestamp: 0,
      volume: 1,
      queue: [],
      playlistId: null,
      listeners: 0,
    });
  }, [currentSession, isHosting, userId]);

  const endSession = useCallback(async () => {
    if (!currentSession || !isHosting) return;
    await updateDJSession(currentSession.id, {
      status: "ended",
      endedAt: Date.now(),
      isPlaying: false,
    });
    await deleteDJSession(currentSession.id);
  }, [currentSession, isHosting]);

  const updateSyncState = useCallback((session: DJSession) => {
    const newSyncState: DJSyncState = {
      sessionId: session.id,
      trackId: session.currentTrackId,
      position: session.playbackPosition,
      isPlaying: session.isPlaying,
      serverTimestamp: Date.now(),
      volume: session.volume,
      queue: session.queue,
      playlistId: session.playlistId,
      listeners: session.listeners.length,
    };
    setSyncState(newSyncState);

    if (driftCheckIntervalRef.current) {
      clearInterval(driftCheckIntervalRef.current);
    }
    driftCheckIntervalRef.current = setInterval(() => {
      if (session.isPlaying && session.currentTrackId) {
        const expectedPosition = session.playbackPosition + (Date.now() - newSyncState.serverTimestamp) / 1000;
        setDrift(expectedPosition - session.playbackPosition);
      }
    }, 5000);
  }, []);

  const broadcastPlaybackState = useCallback(
    async (updates: {
      currentTrackId?: string | null;
      playbackPosition?: number;
      isPlaying?: boolean;
      volume?: number;
      queue?: string[];
      playlistId?: string | null;
    }) => {
      if (!currentSession || !isHosting) return;
      await updateDJSession(currentSession.id, {
        ...updates,
        playbackPosition: updates.playbackPosition ?? currentSession.playbackPosition,
      });
    },
    [currentSession, isHosting]
  );

  const broadcastPlay = useCallback(
    async (trackId: string, position = 0) => {
      await broadcastPlaybackState({
        currentTrackId: trackId,
        playbackPosition: position,
        isPlaying: true,
      });
    },
    [broadcastPlaybackState]
  );

  const broadcastPause = useCallback(
    async (position: number) => {
      await broadcastPlaybackState({
        playbackPosition: position,
        isPlaying: false,
      });
    },
    [broadcastPlaybackState]
  );

  const broadcastSeek = useCallback(
    async (position: number) => {
      await broadcastPlaybackState({
        playbackPosition: position,
      });
    },
    [broadcastPlaybackState]
  );

  const broadcastQueueUpdate = useCallback(
    async (queue: string[], playlistId?: string | null) => {
      await broadcastPlaybackState({ queue, playlistId });
    },
    [broadcastPlaybackState]
  );

  const broadcastVolume = useCallback(
    async (volume: number) => {
      await broadcastPlaybackState({ volume });
    },
    [broadcastPlaybackState]
  );

  const updateLocalVolume = useCallback((volume: number) => {
    const clamped = Math.max(0, Math.min(1, volume));
    setLocalVolume(clamped);
    if (listenerRef.current && currentSession) {
      const updatedListener = { ...listenerRef.current, localVolume: clamped };
      listenerRef.current = updatedListener;
      updateListenerSync(currentSession.id, userId, true, Date.now());
    }
  }, [currentSession, userId]);

  const syncToServerPosition = useCallback(() => {
    if (!currentSession || !isHosting) return;
    const { playbackPosition, isPlaying, serverTimestamp } = syncState;
    const now = Date.now();
    const elapsed = (now - serverTimestamp) / 1000;
    const expectedPosition = isPlaying ? playbackPosition + elapsed : playbackPosition;
    broadcastSeek(expectedPosition);
  }, [currentSession, isHosting, syncState, broadcastSeek]);

  const requestSync = useCallback(async () => {
    if (!currentSession) return;
    await updateListenerSync(currentSession.id, userId, true, Date.now());
  }, [currentSession, userId]);

  return {
    // State
    activeSessions,
    currentSession,
    isHosting,
    isJoined,
    listeners,
    syncState,
    localVolume,
    isSyncing,
    drift,

    // Actions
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
  };
}