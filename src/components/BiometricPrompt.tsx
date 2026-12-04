import React, { useState, useEffect, useRef, useCallback } from "react";
import { Check, X, Smartphone, Fingerprint, Eye, EyeOff } from "lucide-react";

interface BiometricPromptProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  title?: string;
  description?: string;
  actionName?: string;
}

export function BiometricPrompt({
  isOpen,
  onClose,
  onSuccess,
  title = "Biometric Authentication",
  description = "Verify your identity to access sensitive controls",
  actionName = "this action",
}: BiometricPromptProps) {
  const [state, setState] = useState<"idle" | "scanning" | "success" | "error" | "pin">("idle");
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState(false);
  const [webAuthnSupported, setWebAuthnSupported] = useState(false);
  const [credentialId, setCredentialId] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const ringRef = useRef<SVGCircleElement>(null);
  const checkPathRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    if (isOpen) {
      checkSupport();
      setState("idle");
      setPin("");
      setPinError(false);
    }
  }, [isOpen]);

  const checkSupport = useCallback(async () => {
    if (typeof window === "undefined") return;

    const hasWebAuthn = window.PublicKeyCredential &&
      typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === "function";

    if (hasWebAuthn) {
      try {
        const available = await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
        setWebAuthnSupported(available);
        if (available) {
          const existingCred = sessionStorage.getItem("il_biometric_credential");
          if (existingCred) setCredentialId(existingCred);
        }
      } catch {
        setWebAuthnSupported(false);
      }
    } else {
      setWebAuthnSupported(false);
    }
  }, []);

  const startBiometric = useCallback(async () => {
    if (!webAuthnSupported) {
      setState("pin");
      return;
    }

    setState("scanning");

    try {
      const challenge = new Uint8Array(32);
      crypto.getRandomValues(challenge);

      const credential = await navigator.credentials.create({
        publicKey: {
          challenge,
          rp: { name: "Indore Legends", id: window.location.hostname },
          user: {
            id: new TextEncoder().encode("il_user"),
            name: "Indore Legends User",
            displayName: "Indore Legends User",
          },
          pubKeyCredParams: [{ type: "public-key", alg: -7 }],
          authenticatorSelection: {
            authenticatorAttachment: "platform",
            userVerification: "required",
            requireResidentKey: false,
          },
          timeout: 60000,
          attestation: "none",
        },
      });

      if (credential) {
        setState("success");
        sessionStorage.setItem("il_biometric_unlocked", "true");
        sessionStorage.setItem("il_biometric_credential", credential.id);
        setTimeout(() => {
          onSuccess();
          onClose();
        }, 800);
      }
    } catch (err) {
      console.log("WebAuthn error:", err);
      setState("error");
      setTimeout(() => setState("idle"), 1500);
    }
  }, [webAuthnSupported, onSuccess, onClose]);

  const handlePinSubmit = useCallback(() => {
    if (pin === "450718" || pin === ADMIN_PIN) {
      setState("success");
      sessionStorage.setItem("il_biometric_unlocked", "true");
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 500);
    } else {
      setPinError(true);
      setPin("");
      setTimeout(() => setPinError(false), 500);
    }
  }, [pin, onSuccess, onClose]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handlePinSubmit();
    if (e.key === "Escape") onClose();
  };

  const ADMIN_PIN = "450718";

  const ringRadius = 48;
  const ringCircumference = 2 * Math.PI * ringRadius;

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="biometric-title">
      <div className="modal-box" style={{ maxWidth: 380 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ textAlign: "center", padding: "8px 0 4px" }}>
          <h2 id="biometric-title" style={{ margin: "0 0 6px", fontSize: 20, fontWeight: 900, color: "var(--gold)" }}>
            {title}
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.5 }}>
            {description} <br />
            <span style={{ color: "var(--gold)", fontWeight: 700 }}>{actionName}</span>
          </p>
        </div>

        <div style={{ display: "flex", justifyContent: "center", margin: "16px 0 8px" }}>
          <svg ref={svgRef} width={120} height={120} viewBox="0 0 120 120" style={{ transform: "rotate(-90deg)" }}>
            <defs>
              <linearGradient id="ringGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--emerald)" />
                <stop offset="50%" stopColor="var(--cyan)" />
                <stop offset="100%" stopColor="var(--gold)" />
              </linearGradient>
            </defs>

            <circle
              cx={60}
              cy={60}
              r={ringRadius}
              fill="none"
              stroke="rgba(148,163,184,0.15)"
              strokeWidth={6}
            />

            <circle
              ref={ringRef}
              cx={60}
              cy={60}
              r={ringRadius}
              fill="none"
              stroke="url(#ringGradient)"
              strokeWidth={6}
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={state === "scanning" ? 0 : ringCircumference}
              style={{
                transition: `stroke-dashoffset 0.8s ${state === "scanning" ? "cubic-bezier(0.22, 1, 0.36, 1)" : "ease-out"}`,
                filter: "drop-shadow(0 0 8px rgba(16,185,129,0.6))",
              }}
            />

            <circle
              cx={60}
              cy={60}
              r={38}
              fill="none"
              stroke="rgba(250,204,21,0.3)"
              strokeWidth={2}
              strokeDasharray="8 12"
              style={{
                animation: state === "scanning" ? "spin 2s linear infinite" : "none",
              }}
            />

            <style jsx>{`
              @keyframes spin { to { transform: rotate(360deg); } }
            `}</style>
          </svg>
        </div>

        <div style={{ textAlign: "center", minHeight: 50 }}>
          {state === "idle" && (
            <button
              type="button"
              className="hype-btn"
              style={{ width: "100%", maxWidth: 260, padding: "14px 24px", fontSize: 15 }}
              onClick={startBiometric}
            >
              {webAuthnSupported ? (
                <>
                  <Fingerprint size={20} style={{ marginRight: 8 }} />
                  Use Face ID / Fingerprint
                </>
              ) : (
                <>
                  <Smartphone size={20} style={{ marginRight: 8 }} />
                  Use Device Unlock
                </>
              )}
            </button>
          )}

          {state === "scanning" && (
            <div style={{ color: "var(--cyan)", fontSize: 14, fontWeight: 700 }}>
              Scanning... Look at your device or touch the sensor
            </div>
          )}

          {state === "success" && (
            <svg
              width={80}
              height={80}
              viewBox="0 0 80 80"
              style={{ margin: "0 auto", filter: "drop-shadow(0 0 12px rgba(16,185,129,0.8))" }}
            >
              <circle
                cx={40}
                cy={40}
                r={36}
                fill="none"
                stroke="var(--emerald)"
                strokeWidth={5}
                strokeDasharray={2 * Math.PI * 36}
                strokeDashoffset={0}
                style={{ animation: "drawCircle 0.5s cubic-bezier(0.22, 1, 0.36, 1) forwards" }}
              />
              <path
                ref={checkPathRef}
                d="M24 40 L36 52 L56 28"
                fill="none"
                stroke="var(--emerald)"
                strokeWidth={5}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={50}
                strokeDashoffset={50}
                style={{ animation: "drawCheck 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) 0.3s forwards" }}
              />
              <style jsx>{`
                @keyframes drawCircle { from { stroke-dashoffset: 226; } to { stroke-dashoffset: 0; } }
                @keyframes drawCheck { from { stroke-dashoffset: 50; } to { stroke-dashoffset: 0; } }
              `}</style>
            </svg>
          )}

          {state === "error" && (
            <div style={{ color: "var(--coral)", fontSize: 14, fontWeight: 700, animation: "shake 0.4s ease-in-out" }}>
              <X size={24} style={{ marginRight: 6, verticalAlign: "middle" }} />
              Not recognized. Try again or use PIN.
            </div>
          )}

          {state === "pin" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10, alignItems: "center", maxWidth: 260, margin: "0 auto" }}>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <input
                  type="password"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Enter 6-digit PIN"
                  style={{
                    width: "100%",
                    padding: "14px 16px",
                    fontSize: 18,
                    fontWeight: 900,
                    letterSpacing: "0.3em",
                    textAlign: "center",
                    borderRadius: 14,
                    border: `2px solid ${pinError ? "var(--coral)" : "rgba(148,163,184,0.3)"}`,
                    background: "rgba(5,8,22,0.9)",
                    color: "var(--text)",
                    fontFamily: "inherit",
                    outline: "none",
                    transition: "border-color 0.2s",
                  }}
                  autoFocus
                  maxLength={6}
                />
              </div>
              <button
                type="button"
                className="hype-btn"
                style={{ width: "100%", padding: "12px", fontSize: 14 }}
                onClick={handlePinSubmit}
              >
                Unlock
              </button>
              <p style={{ margin: 0, fontSize: 11, color: "var(--muted)" }}>
                Admin PIN or device fallback
              </p>
            </div>
          )}
        </div>

        <button
          type="button"
          className="ghost-pill"
          style={{ marginTop: 12, width: "100%" }}
          onClick={onClose}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

export function useBiometricGate() {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [promptState, setPromptState] = useState<{
    open: boolean;
    resolve: ((value: boolean) => void) | null;
    title: string;
    description: string;
    actionName: string;
  }>({
    open: false,
    resolve: null,
    title: "Biometric Authentication",
    description: "Verify your identity to access sensitive controls",
    actionName: "this action",
  });

  useEffect(() => {
    const saved = sessionStorage.getItem("il_biometric_unlocked");
    if (saved === "true") setIsUnlocked(true);
  }, []);

  const requestAccess = useCallback((
    title: string,
    description: string,
    actionName: string
  ): Promise<boolean> => {
    if (isUnlocked) return Promise.resolve(true);

    return new Promise((resolve) => {
      setPromptState({
        open: true,
        resolve,
        title,
        description,
        actionName,
      });
    });
  }, [isUnlocked]);

  const handleSuccess = useCallback(() => {
    setIsUnlocked(true);
    if (promptState.resolve) {
      promptState.resolve(true);
      setPromptState({ ...promptState, open: false, resolve: null });
    }
  }, [promptState]);

  const handleClose = useCallback(() => {
    if (promptState.resolve) {
      promptState.resolve(false);
      setPromptState({ ...promptState, open: false, resolve: null });
    }
  }, [promptState]);

  return {
    isUnlocked,
    promptState,
    requestAccess,
    handleSuccess,
    handleClose,
  };
}