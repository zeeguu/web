import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook } from "@testing-library/react";

const native = vi.hoisted(() => ({ isNative: true, hide: vi.fn(async () => {}) }));
vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => native.isNative } }));
vi.mock("@capacitor/splash-screen", () => ({ SplashScreen: { hide: native.hide } }));

import useHideSplashScreen, { MAX_SPLASH_WHILE_LOADING_MS } from "../../src/hooks/useHideSplashScreen";

const render = (ready) => renderHook(({ ready }) => useHideSplashScreen(ready), { initialProps: { ready } });

describe("useHideSplashScreen", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    native.isNative = true;
    native.hide.mockClear();
  });
  afterEach(() => vi.useRealTimers());

  it("hides the splash as soon as the app is ready, once", () => {
    const { rerender } = render(false);
    expect(native.hide).not.toHaveBeenCalled();

    rerender({ ready: true });
    expect(native.hide).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(MAX_SPLASH_WHILE_LOADING_MS * 2);
    expect(native.hide).toHaveBeenCalledTimes(1);
  });

  it("shows the loader when loading takes long", () => {
    render(false);
    vi.advanceTimersByTime(MAX_SPLASH_WHILE_LOADING_MS);
    expect(native.hide).toHaveBeenCalledTimes(1);
  });

  it("does nothing on the web", () => {
    native.isNative = false;
    render(true);
    expect(native.hide).not.toHaveBeenCalled();
  });
});
