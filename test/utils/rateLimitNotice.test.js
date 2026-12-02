import { describe, test, expect, vi, beforeEach } from "vitest";
import {
  ANON_LIMIT_EVENT,
  RATE_LIMIT_EVENT,
  buildRateLimitError,
  notifyRateLimited,
} from "../../src/utils/rateLimitNotice";

describe("rateLimitNotice", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("dispatches ANON_LIMIT_EVENT with server message for anon_limit", () => {
    const anonHandler = vi.fn();
    const rateHandler = vi.fn();
    window.addEventListener(ANON_LIMIT_EVENT, anonHandler);
    window.addEventListener(RATE_LIMIT_EVENT, rateHandler);

    notifyRateLimited({
      reason: "anon_limit",
      message: "Guest accounts can simplify up to 2 articles per day.",
    });

    window.removeEventListener(ANON_LIMIT_EVENT, anonHandler);
    window.removeEventListener(RATE_LIMIT_EVENT, rateHandler);

    expect(anonHandler).toHaveBeenCalledTimes(1);
    expect(anonHandler.mock.calls[0][0].detail.message).toBe(
      "Guest accounts can simplify up to 2 articles per day.",
    );
    expect(rateHandler).not.toHaveBeenCalled();
  });

  test("dispatches RATE_LIMIT_EVENT for verified rate_limit", () => {
    const rateHandler = vi.fn();
    window.addEventListener(RATE_LIMIT_EVENT, rateHandler);

    notifyRateLimited({
      reason: "rate_limit",
      message: "You've reached the limit for article simplifications.",
    });

    window.removeEventListener(RATE_LIMIT_EVENT, rateHandler);

    expect(rateHandler).toHaveBeenCalledTimes(1);
    expect(rateHandler.mock.calls[0][0].detail.message).toBe(
      "You've reached the limit for article simplifications.",
    );
  });

  test("does not dispatch events on anon_signup_limit (handled by fallback)", () => {
    const anonHandler = vi.fn();
    const rateHandler = vi.fn();
    window.addEventListener(ANON_LIMIT_EVENT, anonHandler);
    window.addEventListener(RATE_LIMIT_EVENT, rateHandler);

    notifyRateLimited({
      reason: "anon_signup_limit",
      message: "Guest sign-ups are busy right now.",
    });

    window.removeEventListener(ANON_LIMIT_EVENT, anonHandler);
    window.removeEventListener(RATE_LIMIT_EVENT, rateHandler);

    expect(anonHandler).not.toHaveBeenCalled();
    expect(rateHandler).not.toHaveBeenCalled();
  });

  test("buildRateLimitError parses JSON 429 response and marks error as rateLimited", async () => {
    const rateHandler = vi.fn();
    window.addEventListener(RATE_LIMIT_EVENT, rateHandler);

    const fakeResponse = {
      status: 429,
      json: () =>
        Promise.resolve({
          reason: "rate_limit",
          message: "Slow down please.",
        }),
    };

    const err = await buildRateLimitError(fakeResponse);

    window.removeEventListener(RATE_LIMIT_EVENT, rateHandler);

    expect(err.status).toBe(429);
    expect(err.rateLimited).toBe(true);
    expect(err.rateLimitReason).toBe("rate_limit");
    expect(err.message).toBe("Slow down please.");
    expect(rateHandler).toHaveBeenCalledTimes(1);
  });
});
