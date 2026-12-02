import { toast } from "react-toastify";

export const ANON_LIMIT_EVENT = "zeeguu-anon-limit-hit";

const DEFAULT_RATE_LIMIT_MESSAGE = "Too many requests right now. Please wait a moment and try again.";

/**
 * Notify the user clearly when an API call returns HTTP 429.
 *
 * - For anonymous (guest) accounts hitting a guest cap (`reason === "anon_limit"`),
 *   dispatches ANON_LIMIT_EVENT so MainAppRouter opens UpgradeAccountModal with
 *   the exact server message explaining what limit was reached.
 * - For verified accounts (or general IP rate limits), shows a deduplicated
 *   warning toast with the server's message.
 * - Skips silently for `anon_signup_limit`, which useAnonymousSignup handles by
 *   falling back to email account creation.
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

  toast.warning(message, { toastId: "zeeguu-rate-limit" });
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
