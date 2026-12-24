import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { centeringOffset } from "./centeringOffset";
import { REVEAL_DURATION_MS, REVEAL_EASING } from "./useFlipOnReveal";

// Right edge of everything laid out in the paragraph, relative to `left`.
// Margins count: the cloze slot has one that belongs to its width.
function rightEdges(paragraph, left) {
  return [...paragraph.childNodes].map((node) => {
    if (node.nodeType === Node.ELEMENT_NODE) {
      const margin = parseFloat(getComputedStyle(node).marginRight) || 0;
      return node.getBoundingClientRect().right + Math.max(0, margin) - left;
    }
    // Bare text, such as the ellipsis of a context cut mid-sentence.
    const range = document.createRange();
    range.selectNodeContents(node);
    return range.getBoundingClientRect().right - left;
  });
}

/**
 * Centers left-aligned text as a block: the lines keep a shared left edge,
 * and the space left over by the longest one is split between both sides.
 * CSS alone can't: once text wraps, its box takes the full width.
 *
 * Moves the box (`left`) rather than narrowing it, so it can never change
 * where the lines break. The element must be position: relative. `transform`
 * is left alone because useFlipOnReveal animates it; call this hook before
 * that one, so it measures the position the glide starts from.
 *
 * With `glide` (once the answer is shown) the text moves to its new place
 * together with the reveal. Without it, the text is simply placed there.
 */
export function useCenteredTextBlock(ref, { glide = false } = {}) {
  const offset = useRef(null);
  const animation = useRef(null);
  const glideRef = useRef(glide);
  glideRef.current = glide;

  const center = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const { left, width } = el.getBoundingClientRect();
    const edges = [...el.querySelectorAll(".textParagraph")].flatMap((p) => rightEdges(p, left));
    const newOffset = centeringOffset(width, edges);
    if (newOffset === offset.current) return;

    // Mid-glide this is where the text is right now, so a second change
    // (the translation arrives a render after the answer) carries on from it.
    const from = getComputedStyle(el).left;
    const isFirst = offset.current === null;
    offset.current = newOffset;
    animation.current?.cancel();
    el.style.left = `${newOffset}px`;
    if (isFirst || !glideRef.current) return;
    animation.current = el.animate?.([{ left: from }, { left: `${newOffset}px` }], {
      duration: REVEAL_DURATION_MS,
      easing: REVEAL_EASING,
    });
  }, [ref]);

  useLayoutEffect(center);

  // Changes that don't re-render the caller: a translation shown on a tapped
  // word, the correction playing in the slot, a rotated phone, a late font.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const mutations = new MutationObserver(center);
    mutations.observe(el, { childList: true, subtree: true, characterData: true });
    const resizes = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(center);
    resizes?.observe(el);
    el.addEventListener("animationend", center);
    document.fonts?.ready.then(center);

    return () => {
      mutations.disconnect();
      resizes?.disconnect();
      el.removeEventListener("animationend", center);
    };
  }, [ref, center]);
}
