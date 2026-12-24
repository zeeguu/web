/**
 * How far to move left-aligned text to the right so that its longest line
 * sits in the middle of the box.
 *
 * @param {number} boxWidth - width available to the text
 * @param {number[]} rightEdges - right edge of each piece of text, from the box's left
 * @returns {number} whole pixels, never negative
 */
export function centeringOffset(boxWidth, rightEdges) {
  if (!rightEdges.length) return 0;
  return Math.max(0, Math.floor((boxWidth - Math.max(...rightEdges)) / 2));
}
