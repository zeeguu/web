// Pure token, MWE, and exercise-solution CSS class and split-marker helpers
// used by TranslatableWord.

export function hasMWEPartnersInSameSentence(word) {
  if (!word.token.mwe_group_id) return false;
  return word.findMWEPartners().length > 1;
}

export function isPartOfSolution(word, solutionWordIds) {
  return Boolean(solutionWordIds && solutionWordIds.includes(word.id));
}

export function isTranslatedMWE(word, mweGroupsWithTranslations) {
  if (word.token.mwe_group_id && mweGroupsWithTranslations?.has(word.token.mwe_group_id)) return true;
  if (word.mweExpression && word.translation) return true;
  if (word.isMwePartner && word.mweExpression) return true;
  return false;
}

// Get color class for separated MWEs (mwe-color-0 through mwe-color-4)
export function getMWEColorClass(word, mweGroupColorMap) {
  if (!word.token.mwe_is_separated) return "";
  if (word.token.mwe_group_id && mweGroupColorMap) {
    const colorIndex = mweGroupColorMap[word.token.mwe_group_id];
    if (colorIndex !== undefined) return `mwe-color-${colorIndex}`;
  }
  return word.mweExpression ? "mwe-color-0" : "";
}

// The number of a split expression, shown after the last word of each of its
// parts: blev¹ "offentligt ydmyget¹. Colors alone didn't say the parts belong
// together. Null for every other word.
export function getSplitMweMarker(word, splitMweMarkers) {
  const groupId = word.token.mwe_group_id;
  if (!groupId || !word.token.mwe_is_separated) return null;
  const marker = splitMweMarkers?.[groupId];
  if (!marker) return null;
  let next = word.next;
  while (next && next.skipRender) next = next.next;
  if (next && next.token.mwe_group_id === groupId) return null;
  return marker;
}

// Get CSS classes for special tokens (punctuation, numbers, symbols)
export function getSpecialTokenClasses(word) {
  const classes = [];
  if (word.token.is_like_num) classes.push("number");

  if (word.token.has_space !== undefined) {
    // Stanza tokenizer
    if (word.token.is_punct || word.token.is_like_symbol) classes.push("no-hover");
  } else {
    // NLTK tokenizer
    if (word.token.is_punct) {
      classes.push("punct", "no-hover");
    }
    if (
      word.token.is_left_punct ||
      (word.token.is_punct && word.prev && [":", ".", ","].includes(word.prev.word.trim()))
    ) {
      classes.push("left-punct");
    }
    if (["–", "—", "\u201c", "\u2019", '"'].includes(word.word.trim())) {
      classes.push("no-margin");
    }
  }
  return classes;
}

// Get MWE-related CSS classes
export function getMWEClasses(
  word,
  { mweGroupsWithTranslations, mweGroupColorMap, highlightedMWEGroupId, loadingMWEGroupId } = {},
) {
  const classes = [];
  const groupId = word.token?.mwe_group_id;
  if (!groupId) return classes;

  const translated = isTranslatedMWE(word, mweGroupsWithTranslations);
  const colorClass = getMWEColorClass(word, mweGroupColorMap);
  const isHighlighted = highlightedMWEGroupId === groupId && hasMWEPartnersInSameSentence(word);
  const isLoading = loadingMWEGroupId === groupId;

  if (translated) {
    classes.push(colorClass || "mwe-adjacent");
    // The whole expression's translation sits on its first word; see
    // mwe-split-head in TranslatableText.sc.js.
    if (word.token.mwe_is_separated && word.translation) classes.push("mwe-split-head");
  } else {
    classes.push("mwe-hover-hint", colorClass);
  }

  if (isLoading) classes.push("mwe-loading", colorClass);
  if (isHighlighted) {
    classes.push("mwe-hover-active");
    if (!translated) classes.push(colorClass);
  }

  return classes;
}

// Get CSS classes for solution expression highlighting in exercises
export function getSolutionHighlightClasses(word, { highlightSolutionExpression, solutionWordIds } = {}) {
  if (highlightSolutionExpression && isPartOfSolution(word, solutionWordIds)) {
    return ["solution-hover-active"];
  }
  return [];
}

export function getWordClass(word, options = {}) {
  return [
    ...getSpecialTokenClasses(word),
    ...getMWEClasses(word, options),
    ...getSolutionHighlightClasses(word, options),
  ]
    .filter(Boolean)
    .join(" ");
}
