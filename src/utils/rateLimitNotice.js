// Kept dependency-free (no React / react-toastify imports) because Zeeguu_API
// (`src/api/classDef.js`) is shared with the Chrome MV3 extension background
// service worker, which has no DOM or window.

export const ANON_LIMIT_EVENT = "zeeguu-anon-limit-hit";
export const RATE_LIMIT_EVENT = "zeeguu-rate-limit-hit";

const DEFAULT_RATE_LIMIT_MESSAGE = "Too many requests right now. Please wait a moment and try again.";

/**
 * Notify the web app clearly when an API call returns HTTP 429.
 *
 * - `anon_limit`: dispatches ANON_LIMIT_EVENT so useAnonymousUpgrade opens
 *   UpgradeAccountModal with the exact server explanation.
 * - `rate_limit`: dispatches RATE_LIMIT_EVENT so MainAppRouter shows a
 *   deduplicated warning toast with the server explanation.
 * - `anon_signup_limit`: ignored here because useAnonymousSignup handles it
 *   by falling back to email account creation.
 */
export function notifyRateLimited(data = {}) {
  if (typeof window === "undefined") return;

  const reason = data?.reason || "rate_limit";
  const message = data?.message || DEFAULT_RATE_LIMIT_MESSAGE;

  if (reason === "anon_signup_limit") {
    return;
  }

  if (reason === "anon_limit") {
    window.dispatchEvent(new CustomEvent(ANON_LIMIT_EVENT, { detail: { message } }));
    return;
  }

  window.dispatchEvent(new CustomEvent(RATE_LIMIT_EVENT, { detail: { message } }));
}

/**
 * Parse a fetch Response with status 429, notify the user clearly, and return
 * a rejected Error carrying status/rateLimited/rateLimitReason metadata.
 */
export function buildRateLimitError(response, fallbackMessage) {
  return response
    .json()
    .catch(() => ({}))
    .then((data) => {
      const payload = {
        reason: data?.reason || "rate_limit",
        message: data?.message || fallbackMessage || DEFAULT_RATE_LIMIT_MESSAGE,
      };
      notifyRateLimited(payload);
      const err = new Error(payload.message);
      err.status = 429;
      err.rateLimited = true;
      err.rateLimitReason = payload.reason;
      return err;
    });
}
