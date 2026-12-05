// Google Drive Connect Component
// Handles OAuth flow and folder selection for Google Drive music library

import React, { useState, useEffect, useCallback } from "react";
import { Folder, Music, CheckCircle, AlertCircle, Loader2, ArrowRight, RefreshCw, X } from "lucide-react";
import {
  buildOAuthUrl,
  exchangeCodeForTokens,
  getUserInfo,
  listDriveFiles,
  getValidAccessToken,
  saveAuth,
  clearAuth,
  getStoredAuth,
  getStoredFolder,
  saveFolder,
  DriveFolderPickerResult,
  SyncLibraryResult,
} from "../../services/googleDriveService";
import { syncLibrary } from "../../services/googleDriveService";
import { useBiometricGate } from "../../components/BiometricPrompt";

interface GoogleDriveConnectProps {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  onConnect?: () => void;
  onSyncComplete?: (result: SyncLibraryResult) => void;
  adminMode?: boolean;
}

export function GoogleDriveConnect({
  clientId,
  clientSecret,
  redirectUri,
  onConnect,
  onSyncComplete,
  adminMode = true,
}: GoogleDriveConnectProps) {
  const [authState, setAuthState] = useState<{
    isConnected: boolean;
    userName?: string;
    userEmail?: string;
    userPicture?: string;
    folderName?: string;
    folderId?: string;
    isLoading: boolean;
    error: string | null;
  }>({
    isConnected: false,
    isLoading: true,
    error: null,
  });

  const [folders, setFolders] = useState<Array<{ id: string; name: string; fileCount: number }>>([]);
  const [showFolderPicker, setShowFolderPicker] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncResult, setLastSyncResult] = useState<SyncLibraryResult | null>(null);
  const [oauthWindow, setOauthWindow] = useState<Window | null>(null);

  const { requestAccess } = useBiometricGate();

  const loadStoredAuth = useCallback(async () => {
    setAuthState((s) => ({ ...s, isLoading: true }));
    try {
      const stored = getStoredAuth();
      const folder = getStoredFolder();

      if (stored && stored.isConnected && stored.accessToken) {
        const validToken = await getValidAccessToken(clientId, clientSecret);
        if (validToken) {
          setAuthState({
            isConnected: true,
            userName: stored.userName,
            userEmail: stored.userEmail,
            userPicture: stored.userPicture,
            folderName: folder?.folderName,
            folderId: folder?.folderId,
            isLoading: false,
            error: null,
          });
          if (folder) setShowFolderPicker(false);
          return;
        }
      }

      setAuthState((s) => ({ ...s, isConnected: false, isLoading: false }));
    } catch (error) {
      setAuthState((s) => ({ ...s, isLoading: false, error: "Failed to load auth state" }));
    }
  }, [clientId, clientSecret]);

  useEffect(() => {
    loadStoredAuth();

    const handleMessage = async (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data.type === "GOOGLE_OAUTH_SUCCESS") {
        const { code, state } = event.data;
        await handleOAuthCallback(code);
        oauthWindow?.close();
        setOauthWindow(null);
      } else if (event.data.type === "GOOGLE_OAUTH_ERROR") {
        setAuthState((s) => ({ ...s, error: event.data.error, isLoading: false }));
        oauthWindow?.close();
        setOauthWindow(null);
      }
    };

    window.addEventListener("message", handleMessage);
    return () => {
      window.removeEventListener("message", handleMessage);
      oauthWindow?.close();
    };
  }, [loadStoredAuth, oauthWindow]);

  const handleOAuthCallback = async (code: string) => {
    setAuthState((s) => ({ ...s, isLoading: true, error: null }));
    try {
      const tokens = await exchangeCodeForTokens(code, clientId, clientSecret, redirectUri);
      if (!tokens) throw new Error("Failed to exchange code for tokens");

      const userInfo = await getUserInfo(tokens.access_token);
      if (!userInfo) throw new Error("Failed to get user info");

      const auth = {
        isConnected: true,
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        tokenExpiry: Date.now() + tokens.expires_in * 1000,
        userEmail: userInfo.email,
        userName: userInfo.name,
        userPicture: userInfo.picture,
      };

      saveAuth(auth);
      setAuthState({
        isConnected: true,
        userName: userInfo.name,
        userEmail: userInfo.email,
        userPicture: userInfo.picture,
        isLoading: false,
        error: null,
      });

      onConnect?.();
    } catch (error) {
      setAuthState((s) => ({ ...s, isLoading: false, error: error instanceof Error ? error.message : "OAuth failed" }));
    }
  };

  const initiateOAuth = async () => {
    if (adminMode) {
      const authorized = await requestAccess(
        "Admin Authentication Required",
        "Connect Google Drive to access music library",
        "Google Drive connection"
      );
      if (!authorized) return;
    }

    const state = "il_dj_" + Date.now() + "_" + Math.random().toString(36).slice(2, 9);
    const oauthUrl = buildOAuthUrl(clientId, redirectUri, state);

    const width = 500;
    const height = 600;
    const left = (window.screen.width - width) / 2;
    const top = (window.screen.height - height) / 2;

    const popup = window.open(
      oauthUrl,
      "Google OAuth",
      `width=${width},height=${height},left=${left},top=${top}`
    );
    setOauthWindow(popup);
  };

  const loadFolders = async () => {
    setAuthState((s) => ({ ...s, isLoading: true }));
    try {
      const accessToken = await getValidAccessToken(clientId, clientSecret);
      if (!accessToken) throw new Error("No valid access token");

      const result = await listDriveFiles("root", accessToken);
      const folderList = result.files
        .filter((f) => f.mimeType === "application/vnd.google-apps.folder")
        .map((f) => ({
          id: f.id,
          name: f.name,
          fileCount: 0,
        }));

      setFolders(folderList);
      setShowFolderPicker(true);
      setAuthState((s) => ({ ...s, isLoading: false }));
    } catch (error) {
      setAuthState((s) => ({ ...s, isLoading: false, error: "Failed to load folders" }));
    }
  };

  const selectFolder = async (folder: { id: string; name: string }) => {
    setAuthState((s) => ({ ...s, isLoading: true }));
    try {
      const accessToken = await getValidAccessToken(clientId, clientSecret);
      if (!accessToken) throw new Error("No valid access token");

      const result = await listDriveFiles(folder.id, accessToken);
      const audioFiles = result.files.filter((f) =>
        ["audio/mpeg", "audio/mp3", "audio/wav", "audio/mp4", "audio/m4a", "audio/ogg", "audio/webm", "audio/flac", "audio/aac"].includes(f.mimeType) ||
        [".mp3", ".wav", ".m4a", ".ogg", ".webm", ".flac", ".aac"].some((ext) => f.name.toLowerCase().endsWith(ext))
      );

      const folderInfo: DriveFolderPickerResult = {
        folderId: folder.id,
        folderName: folder.name,
        fileCount: audioFiles.length,
      };

      saveFolder(folderInfo);
      setAuthState((s) => ({
        ...s,
        folderName: folder.name,
        folderId: folder.id,
        isLoading: false,
      }));
      setShowFolderPicker(false);
    } catch (error) {
      setAuthState((s) => ({ ...s, isLoading: false, error: "Failed to select folder" }));
    }
  };

  const handleSync = async () => {
    if (!authState.folderId) return;
    setSyncing(true);
    try {
      const result = await syncLibrary(clientId, clientSecret);
      setLastSyncResult(result);
      onSyncComplete?.(result);
    } catch (error) {
      setAuthState((s) => ({ ...s, error: error instanceof Error ? error.message : "Sync failed" }));
    } finally {
      setSyncing(false);
    }
  };

  const handleDisconnect = async () => {
    if (adminMode) {
      const authorized = await requestAccess(
        "Admin Authentication Required",
        "Disconnect Google Drive will remove all synced music",
        "Google Drive disconnection"
      );
      if (!authorized) return;
    }

    clearAuth();
    setAuthState({
      isConnected: false,
      isLoading: false,
      error: null,
    });
    setFolders([]);
    setShowFolderPicker(false);
    setLastSyncResult(null);
  };

  if (authState.isLoading && !authState.isConnected) {
    return (
      <div className="dj-connect-card glass-card" style={{ textAlign: "center", padding: 40 }}>
        <Loader2 className="spin" size={32} style={{ margin: "0 auto 16px", color: "var(--gold)" }} />
        <p style={{ color: "var(--muted)" }}>Loading Google Drive connection...</p>
      </div>
    );
  }

  return (
    <div className="dj-connect-container">
      {!authState.isConnected ? (
        <div className="dj-connect-card glass-card">
          <div style={{ textAlign: "center", padding: "24px 16px" }}>
            <div
              style={{
                width: 80,
                height: 80,
                borderRadius: 20,
                background: "linear-gradient(135deg, var(--emerald), var(--cyan))",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 16px",
                boxShadow: "0 8px 32px rgba(16,185,129,0.3)",
              }}
            >
              <Music size={36} style={{ color: "#030714" }} />
            </div>
            <h3 style={{ margin: "0 0 8px", fontSize: 22, fontWeight: 900, color: "var(--text)" }}>
              Connect Google Drive
            </h3>
            <p style={{ margin: "0 0 24px", fontSize: 14, color: "var(--muted)", lineHeight: 1.5 }}>
              Link your Google account to access your music library from Google Drive.
              Select a folder containing your audio files (MP3, WAV, M4A, OGG, FLAC, AAC).
            </p>
            <button
              className="hype-btn"
              style={{ width: "100%", maxWidth: 300, padding: "16px 24px", fontSize: 16 }}
              onClick={initiateOAuth}
              disabled={authState.isLoading}
            >
              <svg width={20} height={20} viewBox="0 0 24 24" style={{ marginRight: 10, verticalAlign: "middle" }}>
                <path
                  fill="currentColor"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="currentColor"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="currentColor"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="currentColor"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              Connect Google Account
            </button>
            {authState.error && (
              <div className="error-toast" style={{ marginTop: 16, padding: 12, background: "rgba(239,68,68,0.15)", borderRadius: 10, color: "var(--coral)", fontSize: 13 }}>
                <AlertCircle size={14} style={{ marginRight: 6, verticalAlign: "middle" }} />
                {authState.error}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="dj-connect-container">
          <div className="dj-connect-card glass-card">
            <div style={{ display: "flex", alignItems: "center", gap: 16, padding: 16 }}>
              {authState.userPicture && (
                <img
                  src={authState.userPicture}
                  alt={authState.userName || "User"}
                  style={{ width: 48, height: 48, borderRadius: "50%", border: "2px solid var(--gold)" }}
                />
              )}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <span style={{ fontWeight: 800, fontSize: 16, color: "var(--text)" }}>
                    {authState.userName || "Connected"}
                  </span>
                  <span className="status-badge connected">Connected</span>
                </div>
                <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {authState.userEmail}
                </div>
              </div>
              <button
                className="ghost-pill"
                style={{ padding: "8px 16px", fontSize: 13 }}
                onClick={handleDisconnect}
              >
                <X size={14} style={{ marginRight: 6, verticalAlign: "middle" }} />
                Disconnect
              </button>
            </div>
          </div>

          {!authState.folderId && (
            <div className="dj-connect-card glass-card" style={{ marginTop: 16 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 14,
                      background: "linear-gradient(135deg, var(--gold), #f59e0b)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Folder size={24} style={{ color: "#030714" }} />
                  </div>
                  <div>
                    <h4 style={{ margin: "0 0 4px", fontSize: 16, fontWeight: 800, color: "var(--text)" }}>
                      Select Music Folder
                    </h4>
                    <p style={{ margin: 0, fontSize: 13, color: "var(--muted)" }}>
                      Choose a folder from Google Drive containing your audio files
                    </p>
                  </div>
                </div>
                <button
                  className="hype-btn"
                  onClick={loadFolders}
                  disabled={authState.isLoading}
                  style={{ padding: "12px 20px" }}
                >
                  <Folder size={18} style={{ marginRight: 8 }} />
                  Browse Folders
                </button>
              </div>
            </div>
          )}

          {authState.folderId && (
            <div className="dj-connect-card glass-card" style={{ marginTop: 16 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 14,
                      background: "linear-gradient(135deg, var(--emerald), var(--cyan))",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <CheckCircle size={24} style={{ color: "#030714" }} />
                  </div>
                  <div>
                    <h4 style={{ margin: "0 0 4px", fontSize: 16, fontWeight: 800, color: "var(--text)" }}>
                      {authState.folderName}
                    </h4>
                    <p style={{ margin: 0, fontSize: 13, color: "var(--muted)" }}>
                      Folder selected · Ready to sync
                    </p>
                  </div>
                </div>
                <button
                  className="hype-btn"
                  onClick={handleSync}
                  disabled={syncing}
                  style={{ padding: "12px 20px" }}
                >
                  {syncing ? (
                    <>
                      <Loader2 className="spin" size={18} style={{ marginRight: 8 }} />
                      Syncing...
                    </>
                  ) : (
                    <>
                      <RefreshCw size={18} style={{ marginRight: 8 }} />
                      Sync Library
                    </>
                  )}
                </button>
              </div>

              {lastSyncResult && (
                <div style={{ padding: "16px", borderTop: "1px solid rgba(148,163,184,0.15)" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, textAlign: "center" }}>
                    <div>
                      <div style={{ fontSize: 24, fontWeight: 900, color: "var(--gold)" }}>{lastSyncResult.newTracks}</div>
                      <div style={{ fontSize: 11, color: "var(--muted)" }}>New Tracks</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 24, fontWeight: 900, color: "var(--emerald)" }}>{lastSyncResult.updatedTracks}</div>
                      <div style={{ fontSize: 11, color: "var(--muted)" }}>Updated</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 24, fontWeight: 900, color: "var(--coral)" }}>{lastSyncResult.removedTracks}</div>
                      <div style={{ fontSize: 11, color: "var(--muted)" }}>Removed</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 24, fontWeight: 900, color: "var(--cyan)" }}>{lastSyncResult.tracks.length}</div>
                      <div style={{ fontSize: 11, color: "var(--muted)" }}>Total</div>
                    </div>
                  </div>
                  {lastSyncResult.errors.length > 0 && (
                    <div style={{ marginTop: 12, padding: 12, background: "rgba(239,68,68,0.1)", borderRadius: 10, fontSize: 12, color: "var(--coral)" }}>
                      <strong>Errors:</strong>
                      <ul style={{ margin: "8px 0 0", paddingLeft: 20 }}>
                        {lastSyncResult.errors.slice(0, 3).map((err, i) => (
                          <li key={i}>{err}</li>
                        ))}
                        {lastSyncResult.errors.length > 3 && (
                          <li>... and {lastSyncResult.errors.length - 3} more</li>
                        )}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {showFolderPicker && folders.length > 0 && (
            <div className="modal-backdrop" onClick={() => setShowFolderPicker(false)}>
              <div className="modal-box" style={{ maxWidth: 500, maxHeight: "80vh", overflow: "auto" }} onClick={(e) => e.stopPropagation()}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", borderBottom: "1px solid rgba(148,163,184,0.15)" }}>
                  <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900, color: "var(--text)" }}>Select Music Folder</h3>
                  <button className="icon-btn" onClick={() => setShowFolderPicker(false)}>
                    <X size={20} />
                  </button>
                </div>
                <div style={{ padding: 8 }}>
                  {folders.map((folder) => (
                    <button
                      key={folder.id}
                      className="folder-option"
                      onClick={() => selectFolder(folder)}
                      style={{
                        width: "100%",
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                        padding: "14px 16px",
                        borderRadius: 12,
                        background: "transparent",
                        border: "none",
                        color: "var(--text)",
                        fontSize: 14,
                        fontWeight: 600,
                        textAlign: "left",
                        cursor: "pointer",
                        transition: "background 0.2s",
                      }}
                    >
                      <div
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: 10,
                          background: "linear-gradient(135deg, var(--gold), #f59e0b)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                        }}
                      >
                        <Folder size={20} style={{ color: "#030714" }} />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {folder.name}
                        </div>
                        <div style={{ fontSize: 11, color: "var(--muted)", fontWeight: 400 }}>
                          {folder.fileCount} audio files
                        </div>
                      </div>
                      <ArrowRight size={18} style={{ color: "var(--muted)" }} />
                    </button>
                  ))}
                </div>
                {folders.length === 0 && (
                  <div style={{ padding: 40, textAlign: "center", color: "var(--muted)" }}>
                    <Folder size={48} style={{ marginBottom: 16, opacity: 0.5 }} />
                    <p>No folders found in Google Drive</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}