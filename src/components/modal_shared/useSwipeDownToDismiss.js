import { useEffect, useRef, useState } from "react";

// Swipe-down-to-dismiss for a phone bottom sheet, the same feel as the article
// preview (ArticlePreviewOverlay): the sheet follows the finger and flings away
// past a threshold, or on a quick flick, else snaps back. A drag starts from
// the grab strip at any time, or from the content when it is scrolled to the
// top (there the push down has nowhere to scroll, so it means "away").
const V_DISMISS_FRACTION = 0.2; // of the viewport height
const FLING_VELOCITY = 0.5; // px per ms at release
const FLING_MIN_DISTANCE = 40; // px
const AXIS_LOCK = 10; // px of travel before the gesture commits
const BACKDROP_FADE_DISTANCE = 300; // px
const EXIT_MS = 200; // the fling runs this long before onClose unmounts

export default function useSwipeDownToDismiss(onClose, { enabled = true, open = true } = {}) {
  const touchStart = useRef(null);
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);

  // A swipe leaves the sheet flung off screen as it closes, and the hook
  // outlives it (the modal stays mounted, closed); put the sheet back once it
  // is gone, or the next opening would be off screen too.
  useEffect(() => {
    if (!open) {
      setDragY(0);
      setDragging(false);
      touchStart.current = null;
    }
  }, [open]);

  function onTouchStart(e, fromBar = false) {
    if (!enabled) return;
    const t = e.touches[0];
    // The sheet itself scrolls (the modal wrapper); decided once, at touch-down.
    const scroller = e.currentTarget.closest("[data-sheet-scroller]");
    const atTop = !scroller || scroller.scrollTop <= 0;
    touchStart.current = { y: t.clientY, x: t.clientX, allowed: fromBar || atTop, axis: null, lastY: t.clientY, lastT: e.timeStamp };
  }

  function onTouchMove(e) {
    const s = touchStart.current;
    if (!s) return;
    const t = e.touches[0];
    const dy = t.clientY - s.y;
    const dx = t.clientX - s.x;
    if (!s.axis) {
      if (dy > AXIS_LOCK && s.allowed && dy > Math.abs(dx)) {
        s.axis = "v";
        setDragging(true);
      } else if (Math.abs(dx) > AXIS_LOCK || Math.abs(dy) > AXIS_LOCK) {
        touchStart.current = null; // an ordinary scroll or tap
        return;
      } else {
        return;
      }
    }
    setDragY(Math.max(0, dy));
    s.lastY = t.clientY;
    s.lastT = e.timeStamp;
  }

  function onTouchEnd(e) {
    const s = touchStart.current;
    touchStart.current = null;
    setDragging(false);
    if (!s || !s.axis) {
      setDragY(0);
      return;
    }
    const end = e.changedTouches[0].clientY;
    const delta = end - s.y;
    const velocity = (end - s.lastY) / Math.max(1, e.timeStamp - s.lastT);
    const flicked = velocity > FLING_VELOCITY && delta > FLING_MIN_DISTANCE;
    if (flicked || delta > window.innerHeight * V_DISMISS_FRACTION) {
      setDragY(window.innerHeight);
      setTimeout(onClose, EXIT_MS);
    } else {
      setDragY(0);
    }
  }

  const transition = dragging ? "none" : `transform ${EXIT_MS}ms ease-out, opacity ${EXIT_MS}ms ease-out`;
  return {
    contentHandlers: { onTouchStart, onTouchMove, onTouchEnd },
    handleHandlers: { onTouchStart: (e) => onTouchStart(e, true), onTouchMove, onTouchEnd },
    wrapperStyle: enabled && dragY > 0 ? { transform: `translateY(${dragY}px)`, transition } : enabled ? { transition } : undefined,
    backdropStyle: enabled
      ? { opacity: Math.max(0, 1 - dragY / BACKDROP_FADE_DISTANCE), transition: dragging ? "none" : `opacity ${EXIT_MS}ms ease-out` }
      : undefined,
  };
}
