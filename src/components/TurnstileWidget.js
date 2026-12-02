import { useEffect, useRef } from "react";

const TURNSTILE_SCRIPT_SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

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
 * Cloudflare Turnstile widget for anonymous web sign-up.
 *
 * Renders nothing when VITE_TURNSTILE_SITE_KEY is unset (local dev and
 * tests). In production (Managed mode), stays invisible for normal browsers
 * and only displays an interactive check for suspected Tor/bot traffic.
 */
export default function TurnstileWidget({ onToken }) {
  const siteKey = getTurnstileSiteKey();
  const containerRef = useRef(null);
  const widgetIdRef = useRef(null);
  const onTokenRef = useRef(onToken);
  onTokenRef.current = onToken;

  useEffect(() => {
    if (!siteKey) return undefined;
    let cancelled = false;

    loadTurnstileScript().then((turnstile) => {
      if (cancelled || !turnstile || !containerRef.current) return;
      widgetIdRef.current = turnstile.render(containerRef.current, {
        sitekey: siteKey,
        appearance: "interaction-only",
        callback: (token) => onTokenRef.current?.(token),
        "expired-callback": () => onTokenRef.current?.(null),
        "error-callback": () => onTokenRef.current?.(null),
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
