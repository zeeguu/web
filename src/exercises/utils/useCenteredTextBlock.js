import { useCallback, useEffect, useLayoutEffect } from "react";
import { centeringOffset } from "./centeringOffset";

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
 * that one, so it measures the final position.
 */
export function useCenteredTextBlock(ref) {
  const center = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const { left, width } = el.getBoundingClientRect();
    const edges = [...el.querySelectorAll(".textParagraph")].flatMap((p) => rightEdges(p, left));
    el.style.left = `${centeringOffset(width, edges)}px`;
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
