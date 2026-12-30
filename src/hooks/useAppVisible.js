import { useEffect, useReducer } from "react";

// Whether the page is on screen: false in a background tab, or while the phone
// is locked during an audio lesson. Read afresh on every render, because
// Capacitor doesn't fire visibilitychange reliably on resume: if the event is
// missed, the component's next render still gets it right.
export default function useAppVisible() {
  const [, rerender] = useReducer((n) => n + 1, 0);

  useEffect(() => {
    document.addEventListener("visibilitychange", rerender);
    window.addEventListener("focus", rerender);
    return () => {
      document.removeEventListener("visibilitychange", rerender);
      window.removeEventListener("focus", rerender);
    };
  }, []);

  return document.visibilityState !== "hidden";
}
