import { useEffect } from "react";
import { Capacitor } from "@capacitor/core";
import useShadowRef from "./useShadowRef";

// Calls `onForeground` whenever the app or browser tab comes back on screen.
// One return can call it twice (both events below), so it must be safe to repeat.
export default function useOnForeground(onForeground) {
  const onForegroundRef = useShadowRef(onForeground);

  useEffect(() => {
    const notify = () => onForegroundRef.current?.();

    const onVisibilityChange = () => {
      if (!document.hidden) notify();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    // Capacitor doesn't fire visibilitychange reliably on resume — also listen
    // for the native lifecycle event so returning to the app is noticed at once.
    let appStateHandle = null;
    let cancelled = false;
    if (Capacitor.getPlatform() !== "web" && Capacitor.isPluginAvailable("App")) {
      (async () => {
        try {
          const { App } = await import("@capacitor/app");
          const handle = await App.addListener("appStateChange", ({ isActive }) => {
            if (isActive) notify();
          });
          if (cancelled) handle.remove();
          else appStateHandle = handle;
        } catch {
          // Best-effort: visibilitychange still covers most returns
        }
      })();
    }

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (appStateHandle) appStateHandle.remove();
    };
  }, [onForegroundRef]);
}
