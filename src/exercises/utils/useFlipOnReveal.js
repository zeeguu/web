import { useLayoutEffect, useRef } from "react";

export const REVEAL_DURATION_MS = 320;
export const REVEAL_EASING = "cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * FLIP animation for the moment an exercise transitions to its reveal
 * layout (other options disappear, headline collapses, chosen element
 * shifts to its solution position). The same DOM node has to be mounted
 * both before and after the flip — for exercises where source/target are
 * different nodes, render both (one hidden) so the ref points at the
 * same element throughout.
 *
 * The start position is read while rendering the reveal, when the DOM still
 * shows the exercise: one taken at mount is out of date once the learner has
 * typed or switched example, and missing if the exercise was still loading.
 * Reading it only then also avoids a forced `getBoundingClientRect` reflow
 * on every parent re-render (e.g. every keystroke into a cloze field).
 */
export function useFlipOnReveal(ref, isExerciseOver, { durationMs = REVEAL_DURATION_MS } = {}) {
  const lastRect = useRef(null);
  const wasOver = useRef(isExerciseOver);

  if (isExerciseOver && !wasOver.current && ref.current && !lastRect.current) {
    lastRect.current = ref.current.getBoundingClientRect();
  }

  useLayoutEffect(() => {
    wasOver.current = isExerciseOver;
    const el = ref.current;
    if (!el || !isExerciseOver || !lastRect.current) return;

    const newRect = el.getBoundingClientRect();
    const dx = lastRect.current.left - newRect.left;
    const dy = lastRect.current.top - newRect.top;
    lastRect.current = null;
    if (dx === 0 && dy === 0) return;

    el.style.transition = "none";
    el.style.transform = `translate(${dx}px, ${dy}px)`;
    // Reading offsetWidth is the canonical reflow-trigger that survives
    // minification — without it the browser collapses the start-state
    // and the end-state into one paint and skips the transition.
    // eslint-disable-next-line no-unused-expressions
    el.offsetWidth;
    el.style.transition = `transform ${durationMs}ms ${REVEAL_EASING}`;
    el.style.transform = "translate(0, 0)";

    const onEnd = () => {
      el.style.transition = "";
      el.style.transform = "";
      el.removeEventListener("transitionend", onEnd);
    };
    el.addEventListener("transitionend", onEnd);

    return () => {
      el.removeEventListener("transitionend", onEnd);
      el.style.transition = "";
      el.style.transform = "";
    };
  }, [isExerciseOver, durationMs, ref]);
}
