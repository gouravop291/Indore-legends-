// DJ Realtime Service
// Handles Firebase Firestore real-time sync for DJ sessions

import { firebaseConfig } from "../firebaseChat";
import type {
  DJSession,
  DJListener,
  DJSyncState,
  MatchDayInfo,
  DJMode,
  DJSessionStatus,
} from "../types/dj";

const COLLECTION_NAME = "dj_sessions";
const BASE_URL =
  "https://firestore.googleapis.com/v1/projects/" +
  firebaseConfig.projectId +
  "/databases/(default)/documents/" +
  COLLECTION_NAME;

function readStringField(
  fields: Record<string, any> | undefined,
  key: string,
  fallback = ""
): string {
  const val = fields?.[key];
  if (!val) return fallback;
  if (typeof val.stringValue === "string") return val.stringValue;
  return fallback;
}

function readNumberField(
  fields: Record<string, any> | undefined,
  key: string,
  fallback = 0
): number {
  const val = fields?.[key];
  if (!val) return fallback;
  if (typeof val.integerValue === "string") {
    const parsed = Number(val.integerValue);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  if (typeof val.doubleValue === "number" && Number.isFinite(val.doubleValue)) {
    return val.doubleValue;
  }
  if (typeof val.timestampValue === "string") {
    const ms = Date.parse(val.timestampValue);
    return Number.isFinite(ms) ? ms : fallback;
  }
  return fallback;
}

function readBooleanField(
  fields: Record<string, any> | undefined,
  key: string,
  fallback = false
): boolean {
  const val = fields?.[key];
  if (!val) return fallback;
  if (typeof val.booleanValue === "boolean") return val.booleanValue;
  return fallback;
}

function readArrayField(
  fields: Record<string, any> | undefined,
  key: string,
  fallback: string[] = []
): string[] {
  const val = fields?.[key];
  if (!val || !val.arrayValue?.values) return fallback;
  return val.arrayValue.values
    .map((v: any) => v.stringValue)
    .filter((v: string) => typeof v === "string");
}

function readMapField(
  fields: Record<string, any> | undefined,
  key: string
): Record<string, any> | null {
  const val = fields?.[key];
  if (!val || !val.mapValue?.fields) return null;
  return val.mapValue.fields;
}

function extractDocId(fullName: string | undefined): string {
  if (!fullName) return "session_" + Math.random().toString(36).slice(2, 9);
  const parts = fullName.split("/");
  return parts[parts.length - 1] || fullName;
}

function parseDJSession(doc: any): DJSession | null {
  const fields = doc.fields;
  if (!fields) return null;

  const matchDayInfo = readMapField(fields, "matchDayInfo");
  const parsedMatchDayInfo: MatchDayInfo | undefined = matchDayInfo
    ? {
        matchId: readStringField(matchDayInfo, "matchId"),
        matchTitle: readStringField(matchDayInfo, "matchTitle"),
        teamA: readStringField(matchDayInfo, "teamA"),
        teamB: readStringField(matchDayInfo, "teamB"),
        startTime: readNumberField(matchDayInfo, "startTime"),
        sessionType: readStringField(matchDayInfo, "sessionType") as
          | "pre_match"
          | "innings_break"
          | "post_match"
          | "celebration",
      }
    : undefined;

  return {
    id: extractDocId(doc.name),
    mode: readStringField(fields, "mode") as DJMode,
    adminId: readStringField(fields, "adminId"),
    adminName: readStringField(fields, "adminName"),
    status: readStringField(fields, "status") as DJSessionStatus,
    currentTrackId: readStringField(fields, "currentTrackId") || null,
    playbackPosition: readNumberField(fields, "playbackPosition"),
    isPlaying: readBooleanField(fields, "isPlaying"),
    playlistId: readStringField(fields, "playlistId") || null,
    queue: readArrayField(fields, "queue"),
    volume: readNumberField(fields, "volume", 1),
    startedAt: readNumberField(fields, "startedAt"),
    endedAt: readNumberField(fields, "endedAt") || undefined,
    listeners: [],
    matchDayInfo: parsedMatchDayInfo,
  };
}

function buildSessionFields(session: Partial<DJSession>): Record<string, any> {
  const fields: Record<string, any> = {};

  if (session.mode) fields.mode = { stringValue: session.mode };
  if (session.adminId) fields.adminId = { stringValue: session.adminId };
  if (session.adminName) fields.adminName = { stringValue: session.adminName };
  if (session.status) fields.status = { stringValue: session.status };
  if (session.currentTrackId !== undefined)
    fields.currentTrackId = { stringValue: session.currentTrackId || "" };
  if (session.playbackPosition !== undefined)
    fields.playbackPosition = { integerValue: String(Math.floor(session.playbackPosition)) };
  if (session.isPlaying !== undefined)
    fields.isPlaying = { booleanValue: session.isPlaying };
  if (session.playlistId !== undefined)
    fields.playlistId = { stringValue: session.playlistId || "" };
  if (session.queue)
    fields.queue = {
      arrayValue: { values: session.queue.map((id) => ({ stringValue: id })) },
    };
  if (session.volume !== undefined)
    fields.volume = { doubleValue: session.volume };
  if (session.startedAt !== undefined)
    fields.startedAt = { integerValue: String(session.startedAt) };
  if (session.endedAt !== undefined)
    fields.endedAt = { integerValue: String(session.endedAt) };

  if (session.matchDayInfo) {
    fields.matchDayInfo = {
      mapValue: {
        fields: {
          matchId: { stringValue: session.matchDayInfo.matchId },
          matchTitle: { stringValue: session.matchDayInfo.matchTitle },
          teamA: { stringValue: session.matchDayInfo.teamA },
          teamB: { stringValue: session.matchDayInfo.teamB },
          startTime: { integerValue: String(session.matchDayInfo.startTime) },
          sessionType: { stringValue: session.matchDayInfo.sessionType },
        },
      },
    };
  }

  return fields;
}

function buildListenerFields(listener: DJListener): Record<string, any> {
  return {
    mapValue: {
      fields: {
        userId: { stringValue: listener.userId },
        userName: { stringValue: listener.userName },
        joinedAt: { integerValue: String(listener.joinedAt) },
        isSynced: { booleanValue: listener.isSynced },
        lastSyncAt: { integerValue: String(listener.lastSyncAt) },
        localVolume: { doubleValue: listener.localVolume },
      },
    },
  };
}

export async function createDJSession(
  session: Omit<DJSession, "id">
): Promise<DJSession | null> {
  try {
    const url = BASE_URL + "?key=" + encodeURIComponent(firebaseConfig.apiKey);
    const payload = { fields: buildSessionFields(session) };

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      throw new Error("Failed to create session: " + res.status);
    }

    const savedDoc = await res.json();
    return parseDJSession(savedDoc);
  } catch (error) {
    console.error("Create DJ session error:", error);
    return null;
  }
}

export async function updateDJSession(
  sessionId: string,
  updates: Partial<DJSession>
): Promise<boolean> {
  try {
    const url =
      BASE_URL +
      "/" +
      sessionId +
      "?key=" +
      encodeURIComponent(firebaseConfig.apiKey);

    const payload = { fields: buildSessionFields(updates) };

    const res = await fetch(url, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });

    return res.ok;
  } catch (error) {
    console.error("Update DJ session error:", error);
    return false;
  }
}

export async function deleteDJSession(sessionId: string): Promise<boolean> {
  try {
    const url =
      BASE_URL +
      "/" +
      sessionId +
      "?key=" +
      encodeURIComponent(firebaseConfig.apiKey);

    const res = await fetch(url, {
      method: "DELETE",
      headers: { Accept: "application/json" },
    });

    return res.ok;
  } catch (error) {
    console.error("Delete DJ session error:", error);
    return false;
  }
}

export async function getDJSession(sessionId: string): Promise<DJSession | null> {
  try {
    const url =
      BASE_URL +
      "/" +
      sessionId +
      "?key=" +
      encodeURIComponent(firebaseConfig.apiKey);

    const res = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    if (!res.ok) return null;
    const doc = await res.json();
    return parseDJSession(doc);
  } catch (error) {
    console.error("Get DJ session error:", error);
    return null;
  }
}

export async function listActiveDJessions(): Promise<DJSession[]> {
  try {
    const url =
      BASE_URL +
      "?pageSize=50&key=" +
      encodeURIComponent(firebaseConfig.apiKey);

    const res = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    if (!res.ok) return [];
    const data = await res.json();
    const docs = Array.isArray(data.documents) ? data.documents : [];

    const sessions: DJSession[] = [];
    for (const doc of docs) {
      const parsed = parseDJSession(doc);
      if (parsed && (parsed.status === "waiting" || parsed.status === "live")) {
        sessions.push(parsed);
      }
    }

    return sessions.sort((a, b) => b.startedAt - a.startedAt);
  } catch (error) {
    console.error("List DJ sessions error:", error);
    return [];
  }
}

export async function addListenerToSession(
  sessionId: string,
  listener: DJListener
): Promise<boolean> {
  try {
    const session = await getDJSession(sessionId);
    if (!session) return false;

    const existingIndex = session.listeners.findIndex(
      (l) => l.userId === listener.userId
    );
    const updatedListeners = [...session.listeners];
    if (existingIndex >= 0) {
      updatedListeners[existingIndex] = listener;
    } else {
      updatedListeners.push(listener);
    }

    return updateDJSession(sessionId, { listeners: updatedListeners });
  } catch (error) {
    console.error("Add listener error:", error);
    return false;
  }
}

export async function removeListenerFromSession(
  sessionId: string,
  userId: string
): Promise<boolean> {
  try {
    const session = await getDJSession(sessionId);
    if (!session) return false;

    const updatedListeners = session.listeners.filter((l) => l.userId !== userId);
    return updateDJSession(sessionId, { listeners: updatedListeners });
  } catch (error) {
    console.error("Remove listener error:", error);
    return false;
  }
}

export async function updateListenerSync(
  sessionId: string,
  userId: string,
  isSynced: boolean,
  lastSyncAt: number
): Promise<boolean> {
  try {
    const session = await getDJSession(sessionId);
    if (!session) return false;

    const updatedListeners = session.listeners.map((l) =>
      l.userId === userId ? { ...l, isSynced, lastSyncAt } : l
    );
    return updateDJSession(sessionId, { listeners: updatedListeners });
  } catch (error) {
    console.error("Update listener sync error:", error);
    return false;
  }
}

export function subscribeToDJSession(
  sessionId: string,
  onUpdate: (session: DJSession | null) => void,
  onError?: (errorMessage: string) => void
): () => void {
  let active = true;
  let inFlight = false;

  const syncNow = async () => {
    if (!active || inFlight) return;
    inFlight = true;
    try {
      const session = await getDJSession(sessionId);
      if (active) {
        onUpdate(session);
      }
    } catch (err) {
      if (active && onError) {
        const msg = err instanceof Error ? err.message : "Sync failed";
        onError(msg);
      }
    } finally {
      inFlight = false;
    }
  };

  void syncNow();

  const intervalId = window.setInterval(() => {
    if (typeof document !== "undefined" && document.hidden) return;
    void syncNow();
  }, 1000);

  const handleFocusOrVisible = () => {
    if (typeof document !== "undefined" && document.hidden) return;
    void syncNow();
  };

  if (typeof window !== "undefined") {
    window.addEventListener("focus", handleFocusOrVisible);
  }
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", handleFocusOrVisible);
  }

  return () => {
    active = false;
    window.clearInterval(intervalId);
    if (typeof window !== "undefined") {
      window.removeEventListener("focus", handleFocusOrVisible);
    }
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", handleFocusOrVisible);
    }
  };
}

export function subscribeToActiveSessions(
  onUpdate: (sessions: DJSession[]) => void,
  onError?: (errorMessage: string) => void
): () => void {
  let active = true;
  let inFlight = false;

  const syncNow = async () => {
    if (!active || inFlight) return;
    inFlight = true;
    try {
      const sessions = await listActiveDJessions();
      if (active) {
        onUpdate(sessions);
      }
    } catch (err) {
      if (active && onError) {
        const msg = err instanceof Error ? err.message : "Sync failed";
        onError(msg);
      }
    } finally {
      inFlight = false;
    }
  };

  void syncNow();

  const intervalId = window.setInterval(() => {
    if (typeof document !== "undefined" && document.hidden) return;
    void syncNow();
  }, 3000);

  const handleFocusOrVisible = () => {
    if (typeof document !== "undefined" && document.hidden) return;
    void syncNow();
  };

  if (typeof window !== "undefined") {
    window.addEventListener("focus", handleFocusOrVisible);
  }
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", handleFocusOrVisible);
  }

  return () => {
    active = false;
    window.clearInterval(intervalId);
    if (typeof window !== "undefined") {
      window.removeEventListener("focus", handleFocusOrVisible);
    }
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", handleFocusOrVisible);
    }
  };
}

export function generateSessionId(): string {
  return "dj_" + Date.now() + "_" + Math.random().toString(36).slice(2, 9);
}

export function createDJListener(
  userId: string,
  userName: string,
  localVolume = 1
): DJListener {
  return {
    userId,
    userName,
    joinedAt: Date.now(),
    isSynced: false,
    lastSyncAt: Date.now(),
    localVolume,
  };
}