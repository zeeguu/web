import React from "react";

// Highlight the target word(s) in a sentence - handles MWEs (multi-word expressions)
export function highlightTargetWord(sentence, targetWord) {
  if (!sentence || !targetWord) return sentence;

  // Split target into individual words for MWE support
  const targetWords = targetWord.trim().split(/\s+/);

  // Build stems for each word (first 4 chars for fuzzy matching)
  const stems = targetWords.map((word) => {
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return escaped.slice(0, Math.min(4, escaped.length)).toLowerCase();
  });

  // Build regex that matches any of the word stems
  const stemPatterns = stems.map((stem) => `\\b${stem}\\p{L}*`).join("|");
  const regex = new RegExp(`(${stemPatterns})`, "giu");

  return sentence.split(regex).map((part, index) => {
    const partLower = part.toLowerCase();
    // Check if this part matches any of our stems
    const isMatch = stems.some((stem) => partLower.startsWith(stem) && part.match(/^\p{L}+$/u));

    if (isMatch) {
      return (
        <span key={index} style={{ color: "#ff8c42", fontWeight: "bold" }}>
          {part}
        </span>
      );
    }
    return part;
  });
}

export function getTranslationKey(translation) {
  return translation.toLowerCase();
}

// Check if translation is valid (not just echoing input)
export function isValidTranslation(translation, originalWord) {
  if (!translation) return false;
  // If translation equals input, translation service found nothing
  if (translation.toLowerCase() === originalWord.toLowerCase()) return false;
  // Single letter translations are usually garbage
  if (translation.length === 1) return false;
  return true;
}

// Filter valid, deduplicated translations within length limits
export function filterTranslations(data, inputWord) {
  if (!data || !data.translations) return [];
  const seen = new Set();
  return data.translations.filter((t) => {
    if (t.translation.length > 100) return false;
    const key = t.translation.toLowerCase();
    if (seen.has(key)) return false;
    if (!isValidTranslation(t.translation, inputWord)) return false;
    seen.add(key);
    return true;
  });
}
