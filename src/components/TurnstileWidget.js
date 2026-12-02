import { useEffect, useRef, useState, useCallback } from "react";

const TURNSTILE_SCRIPT_SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const TURNSTILE_WAIT_TIMEOUT_MS = 4000;

let scriptPromise = null;

function loadTurnstileScript() {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve) => {
    const existing = document.querySelector(`script[src="${TURNSTILE_SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve(window.turnstile || null));
      existing.addEventListener("error", () => resolve(null));
      return;
    }
    const script = document.createElement("script");
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.turnstile || null);
    script.onerror = () => resolve(null);
    document.head.appendChild(script);
  });

  return scriptPromise;
}

const PROD_ZEEGUU_TURNSTILE_SITE_KEY = "0x4AAAAAAGchK7EPPGunFTcE";

export function getTurnstileSiteKey() {
  const configured = (import.meta.env?.VITE_TURNSTILE_SITE_KEY || "").trim();
  if (configured === "off") return "";
  if (configured) return configured;

  // Site keys are public; default to the zeeguu-web Cloudflare widget on
  // production zeeguu.org builds while staying disabled in dev/test/previews.
  if (
    import.meta.env?.PROD &&
    typeof window !== "undefined" &&
    /(^|\.)zeeguu\.org$/i.test(window.location?.hostname || "")
  ) {
    return PROD_ZEEGUU_TURNSTILE_SITE_KEY;
  }
  return "";
}

/**
 * Coordinates form submission with Turnstile so fast clicks before the
 * invisible check completes wait briefly for the token instead of submitting
 * null and bouncing unnecessarily to email signup.
 */
export function useTurnstileSubmit(active, onReadyToSubmit) {
  const siteKey = getTurnstileSiteKey();
  const enabled = Boolean(active && siteKey);
  const [token, setToken] = useState(null);
  const [status, setStatus] = useState(enabled ? "loading" : "disabled");
  const [isWaitingForTurnstile, setIsWaitingForTurnstile] = useState(false);

  const onSubmitRef = useRef(onReadyToSubmit);
  onSubmitRef.current = onReadyToSubmit;

  useEffect(() => {
    if (!enabled) {
      setStatus("disabled");
      setToken(null);
      setIsWaitingForTurnstile(false);
    } else if (status === "disabled") {
      setStatus("loading");
    }
  }, [enabled, status]);

  // Once a queued submission is waiting, fire as soon as Turnstile resolves
  // (ready or error) or after TURNSTILE_WAIT_TIMEOUT_MS so nobody is ever stuck.
  useEffect(() => {
    if (!isWaitingForTurnstile) return undefined;
    if (!enabled || status === "ready" || status === "error") {
      setIsWaitingForTurnstile(false);
      onSubmitRef.current(token);
      return undefined;
    }
    const timer = setTimeout(() => {
      setIsWaitingForTurnstile(false);
      onSubmitRef.current(null);
    }, TURNSTILE_WAIT_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [isWaitingForTurnstile, enabled, status, token]);

  const handleToken = useCallback((nextToken) => {
    setToken(nextToken);
    setStatus(nextToken ? "ready" : "loading");
  }, []);

  const handleStatusChange = useCallback((nextStatus) => {
    setStatus(nextStatus);
  }, []);

  const submitWithTurnstile = useCallback(() => {
    if (!enabled || status === "ready" || status === "error") {
      onSubmitRef.current(token);
      return;
    }
    setIsWaitingForTurnstile(true);
  }, [enabled, status, token]);

  return {
    handleToken,
    handleStatusChange,
    isWaitingForTurnstile,
    submitWithTurnstile,
  };
}

/**
 * Cloudflare Turnstile widget for anonymous web sign-up.
 *
 * Renders nothing when no site key is active (local dev, tests, previews).
 * In production (Managed mode), stays invisible for normal browsers and only
 * displays an interactive check for suspected Tor/bot traffic.
 */
export default function TurnstileWidget({ onToken, onStatusChange }) {
  const siteKey = getTurnstileSiteKey();
  const containerRef = useRef(null);
  const widgetIdRef = useRef(null);
  const onTokenRef = useRef(onToken);
  const onStatusRef = useRef(onStatusChange);
  onTokenRef.current = onToken;
  onStatusRef.current = onStatusChange;

  useEffect(() => {
    if (!siteKey) return undefined;
    let cancelled = false;
    onStatusRef.current?.("loading");

    loadTurnstileScript().then((turnstile) => {
      if (cancelled || !containerRef.current) return;
      if (!turnstile) {
        onTokenRef.current?.(null);
        onStatusRef.current?.("error");
        return;
      }
      widgetIdRef.current = turnstile.render(containerRef.current, {
        sitekey: siteKey,
        appearance: "interaction-only",
        callback: (token) => {
          onTokenRef.current?.(token);
          onStatusRef.current?.("ready");
        },
        "expired-callback": () => {
          onTokenRef.current?.(null);
          onStatusRef.current?.("loading");
        },
        "error-callback": () => {
          onTokenRef.current?.(null);
          onStatusRef.current?.("error");
        },
      });
    });

    return () => {
      cancelled = true;
      if (widgetIdRef.current !== null && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // Ignore teardown errors if script unloaded
        }
        widgetIdRef.current = null;
      }
    };
  }, [siteKey]);

  if (!siteKey) return null;

  return <div ref={containerRef} style={{ display: "flex", justifyContent: "center", margin: "0.5rem 0" }} />;
}
