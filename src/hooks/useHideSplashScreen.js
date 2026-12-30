import { useEffect } from "react";
import { Capacitor } from "@capacitor/core";
import { SplashScreen } from "@capacitor/splash-screen";

// How long the splash may cover the startup loader. On a slow connection the
// loader says more than the splash does ("You're offline", "Still working…").
export const MAX_SPLASH_WHILE_LOADING_MS = 1000;

// Hides the native splash screen as soon as there is a screen to show, instead
// of after a fixed time. If this never runs (the page fails to load), the
// native side hides it after launchShowDuration, see capacitor.config.ts.
export default function useHideSplashScreen(ready) {
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    const hide = () => SplashScreen.hide().catch(() => {});
    if (ready) {
      hide();
      return;
    }
    const timer = setTimeout(hide, MAX_SPLASH_WHILE_LOADING_MS);
    return () => clearTimeout(timer);
  }, [ready]);
}
