import { useEffect, useRef } from "react";
import useOnForeground from "./useOnForeground";
import useShadowRef from "./useShadowRef";

// Calls `onTick` on an interval, and immediately whenever the app comes back
// to the foreground.
//
// Two cadences, because the two situations are not the same. `intervalMs` runs
// while the app is visible — the only time a change on screen can actually be
// seen. While it's hidden, ticks are spaced out to `hiddenIntervalMs` (or
// stopped entirely, if that's null): nobody is looking, browsers throttle
// timers in hidden tabs anyway, and native apps freeze them outright.
//
// The resume callbacks are what make a return to the app feel instant — a
// frozen timer can otherwise be minutes late in firing.
export default function useForegroundPoll(onTick, { intervalMs, hiddenIntervalMs = null }) {
  const onTickRef = useShadowRef(onTick);
  const lastTickRef = useRef(0);

  const tick = () => {
    lastTickRef.current = Date.now();
    if (onTickRef.current) onTickRef.current();
  };

  useOnForeground(tick);

  useEffect(() => {
    const intervalId = setInterval(() => {
      if (!document.hidden) {
        tick();
        return;
      }
      if (hiddenIntervalMs === null) return;
      if (Date.now() - lastTickRef.current >= hiddenIntervalMs) tick();
    }, intervalMs);

    return () => clearInterval(intervalId);
    // eslint-disable-next-line
  }, [intervalMs, hiddenIntervalMs]);
}
