// Group each non-punct word with the right-attached punctuation tokens that
// immediately follow it. Returned groups of >1 token get wrapped in a
// `white-space: nowrap` span by the renderer so the trailing "." or "," can't
// orphan onto a new line. Left-attached punct (opening parens/quotes) stays
// on its own, since it should glue to the next word — that's a separate
// problem we're not solving here.
export function groupWordsWithTrailingPunct(words) {
  const groups = [];
  for (const word of words) {
    const isRightPunct = word.token?.is_punct && !word.token?.is_left_punct;
    if (isRightPunct && groups.length > 0) {
      groups[groups.length - 1].push(word);
    } else {
      groups.push([word]);
    }
  }
  return groups;
}
