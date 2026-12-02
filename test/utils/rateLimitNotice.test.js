import { describe, test, expect, vi, beforeEach } from "vitest";
import { toast } from "react-toastify";
import { ANON_LIMIT_EVENT, buildRateLimitError, notifyRateLimited } from "../../src/utils/rateLimitNotice";

vi.mock("react-toastify", () => ({
  toast: {
    warning: vi.fn(),
  },
}));

describe("rateLimitNotice", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("dispatches ANON_LIMIT_EVENT with server message for anon_limit", () => {
    const handler = vi.fn();
    window.addEventListener(ANON_LIMIT_EVENT, handler);

    notifyRateLimited({
      reason: "anon_limit",
      message: "Guest accounts can simplify up to 2 articles per day.",
    });

    window.removeEventListener(ANON_LIMIT_EVENT, handler);

    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler.mock.calls[0][0].detail.message).toBe(
      "Guest accounts can simplify up to 2 articles per day.",
    );
    expect(toast.warning).not.toHaveBeenCalled();
  });

  test("shows deduplicated warning toast for verified rate_limit", () => {
    notifyRateLimited({
      reason: "rate_limit",
      message: "You've reached the limit for article simplifications.",
    });

    expect(toast.warning).toHaveBeenCalledWith(
      "You've reached the limit for article simplifications.",
      { toastId: "zeeguu-rate-limit" },
    );
  });

  test("does not toast on anon_signup_limit (handled by fallback)", () => {
    notifyRateLimited({
      reason: "anon_signup_limit",
      message: "Guest sign-ups are busy right now.",
    });

    expect(toast.warning).not.toHaveBeenCalled();
  });

  test("buildRateLimitError parses JSON 429 response and marks error as rateLimited", async () => {
    const fakeResponse = {
      status: 429,
      json: () =>
        Promise.resolve({
          reason: "rate_limit",
          message: "Slow down please.",
        }),
    };

    const err = await buildRateLimitError(fakeResponse);

    expect(err.status).toBe(429);
    expect(err.rateLimited).toBe(true);
    expect(err.rateLimitReason).toBe("rate_limit");
    expect(err.message).toBe("Slow down please.");
    expect(toast.warning).toHaveBeenCalledTimes(1);
  });
});
