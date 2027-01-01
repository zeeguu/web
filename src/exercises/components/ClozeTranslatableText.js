import { useState, createElement, useMemo, useEffect } from "react";
import styled from "styled-components";
import TranslatableWord from "../../reader/TranslatableWord";
import * as s from "../../reader/TranslatableText.sc";
import { groupWordsWithTrailingPunct } from "../../reader/groupWordsWithTrailingPunct";
import { removePunctuation } from "../../utils/text/preprocessing";
import { orange600 } from "../../components/colors";

// Overrides the reading-view mwe-adjacent styling so the cloze bookmark
// renders in the same bright-bold orange as the pre-reveal
// renderHighlightedWord marker — otherwise the post-reveal chip styling
// drops to the pale `--mwe-adjacent-color` and looks like a step-down.
// Setting the CSS variable on a parent doesn't work because
// s.TranslatableText re-declares it, so override color/decoration-color
// directly.
const ExerciseTargetEmphasis = styled.div`
  /* Three bookmark-shape variants the rules cover:
     - Contiguous MWE → z-tag.mwe-adjacent
     - Separated MWE → z-tag[class*="mwe-color-"]
     - Single-word bookmark → plain z-tag with a z-tran child
     The :has(z-tran) selector catches the single-word case (and works
     as a safety net for any future shape). Triple-& bumps specificity
     above the reading-view !important defaults. */
  &&& z-tag.mwe-adjacent z-orig,
  &&& z-tag[class*="mwe-color-"] z-orig,
  &&& z-tag:has(z-tran) z-orig {
    color: ${orange600} !important;
    text-decoration-color: ${orange600} !important;
    font-weight: 700 !important;
  }
  /* Inner-span border-bottom is only needed for single-word bookmarks
     (which don't get a text-decoration underline on the outer z-orig).
     MWE-classified bookmarks already get a dotted underline on z-orig
     itself from TranslatableText.sc.js — adding the inner span border
     stacks two underlines (the "afslået" double-underline symptom). */
  &&& z-tag:has(z-tran):not(.mwe-adjacent):not([class*="mwe-color-"]) z-orig span {
    border-bottom: 2px dotted ${orange600} !important;
    font-weight: 700 !important;
  }
  /* A translation wider than its word widens the word's box; share the
     extra space between both sides instead of leaving a gap after it. */
  &&& z-tag:has(z-tran) {
    text-align: center;
  }
  /* Chip styling — applies to any chip rendered in the exercise
     context. pointer-events:none + hiding the ▼ keeps the chip a
     static study annotation. */
  &&& z-tag z-tran {
    pointer-events: none;
    font-size: 0.95em !important;
    animation: cloze-chip-reveal 280ms ease-out;
  }
  &&& z-tag z-tran .arrow {
    display: none !important;
  }

  @keyframes cloze-chip-reveal {
    from {
      opacity: 0;
      transform: translateY(4px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
`;

// Bold-orange marker for ContextWithExchange-based exercises (no slot;
// the target word stays visible in the sentence and we just colour it).
const HighlightedWord = styled.span`
  color: ${orange600};
  font-weight: bold;
`;

// Keeps a word, or the cloze slot, on the same line as the comma or period
// after it. The slot's margin stands in for the space after a word, so it
// goes when the sentence has none there.
const WordWithPunctuation = styled.span`
  white-space: nowrap;
  && > ${s.ClozeWrapper} {
    ${({ $noSpaceBefore }) => $noSpaceBefore && "margin-right: 0;"}
  }
`;

// A multi-word answer is fused into one word whose own token is its first;
// the space after it is that of its last.
function hasSpaceAfter(word) {
  return word?.mergedTokens.at(-1).has_space !== false;
}

/**
 * Renders translatable text with a "slot" for cloze exercises.
 *
 * The cloze bookmark itself is pre-loaded onto the underlying
 * InteractiveText via its `previousBookmarks` argument (same path
 * ArticleReader uses for `past_bookmarks`), so reading-view's
 * TranslatableWord renders the revealed cloze with chip + dotted
 * underline + MWE-partner styling for free. This component only
 * adds the input slot during the exercise, and flips
 * `isTranslationVisible` on the cloze word(s) when the exercise
 * is over so the chip appears automatically post-reveal.
 */
export function ClozeTranslatableText({
  interactiveText,
  translating,
  pronouncing,
  translatedWords,
  setTranslatedWords,
  leftEllipsis,
  rightEllipsis,
  isExerciseOver,
  clozeWordIds = [],
  nonTranslatableWords,
  renderClozeSlot = null,
}) {
  const [translationCount, setTranslationCount] = useState(0);

  const divType = interactiveText.formatting ? interactiveText.formatting : "div";

  const paragraphs = useMemo(() => {
    return interactiveText ? interactiveText.getParagraphs() : [];
  }, [interactiveText]);

  // Post-reveal: flip isTranslationVisible on every cloze word so the
  // chip auto-shows (ArticleReader's past bookmarks would otherwise
  // require a tap to surface the chip).
  useEffect(() => {
    if (!isExerciseOver || !interactiveText || !clozeWordIds.length) return;
    const clozeIdSet = new Set(clozeWordIds);
    for (const par of interactiveText.paragraphsAsLinkedWordLists) {
      let w = par.linkedWords.head;
      while (w) {
        if (clozeIdSet.has(w.id) && w.translation) {
          w.isTranslationVisible = true;
        }
        w = w.next;
      }
    }
    setTranslationCount((c) => c + 1);
  }, [isExerciseOver, interactiveText, clozeWordIds]);

  const nonTranslatableWordIds = useMemo(() => {
    if (!nonTranslatableWords || !interactiveText || isExerciseOver) return [];

    const targetWords = nonTranslatableWords.split(" ").map((w) => removePunctuation(w).toLowerCase());
    const linkedWordLists = interactiveText.paragraphsAsLinkedWordLists;
    if (!linkedWordLists || !linkedWordLists[0]) return [];

    const foundIds = [];
    let word = linkedWordLists[0].linkedWords.head;

    while (word) {
      if (removePunctuation(word.word).toLowerCase() === targetWords[0]) {
        let currentWord = word;
        let matchedIds = [];
        let matched = true;

        for (const target of targetWords) {
          if (currentWord && removePunctuation(currentWord.word).toLowerCase() === target) {
            matchedIds.push(currentWord.id);
            currentWord = currentWord.next;
          } else {
            matched = false;
            break;
          }
        }

        if (matched) {
          foundIds.push(...matchedIds);
        }
      }
      word = word.next;
    }

    return foundIds;
  }, [interactiveText, nonTranslatableWords, isExerciseOver]);

  function wordUpdated() {
    setTranslationCount(translationCount + 1);
  }

  function renderTranslatableWord(word) {
    return (
      <TranslatableWord
        interactiveText={interactiveText}
        key={word.id}
        word={word}
        wordUpdated={wordUpdated}
        translating={translating}
        pronouncing={pronouncing}
        translatedWords={translatedWords}
        setTranslatedWords={setTranslatedWords}
        disableTranslation={nonTranslatableWordIds.includes(word.id)}
      />
    );
  }

  // Highlight target words for ContextWithExchange-based exercises (no slot,
  // highlight-only) — e.g. TranslateL2toL1 where the user reads the L2
  // sentence and needs the target word visually marked.
  function renderHighlightedWord(word) {
    return <HighlightedWord key={word.id}>{word.word + " "}</HighlightedWord>;
  }

  // One slot stands for the whole answer: its other words are not rendered.
  function isHiddenBySlot(word) {
    return !isExerciseOver && renderClozeSlot && clozeWordIds.includes(word.id) && word.id !== clozeWordIds[0];
  }

  // Hidden words go before grouping, so that the comma after "et våben"
  // attaches to the slot and not to the hidden "våben".
  function renderWords(words) {
    return groupWordsWithTrailingPunct(words.filter((word) => !isHiddenBySlot(word))).map((group) =>
      group.length === 1 ? (
        renderWordJSX(group[0])
      ) : (
        <WordWithPunctuation key={`g${group[0].id}`} $noSpaceBefore={!hasSpaceAfter(group[1].prev)}>
          {group.map((word) => renderWordJSX(word))}
        </WordWithPunctuation>
      ),
    );
  }

  function renderWordJSX(word) {
    const isPartOfCloze = clozeWordIds.includes(word.id);

    // Cloze exercises with input slot: the slot takes the place of the first
    // cloze word (isHiddenBySlot drops the rest). Post-reveal the
    // bookmark-restoration path (via TranslatableWord) renders the answer.
    if (isPartOfCloze && !isExerciseOver && renderClozeSlot) {
      return renderClozeSlot(word.id);
    }

    // Highlight-only exercises (no slot): pre-reveal we use a bold-orange
    // marker because the bookmark-restoration dotted underline alone is
    // too subtle to read as "this is the target word". Post-reveal we
    // defer to TranslatableWord so the chip surfaces above the bookmark
    // word (driven by the isTranslationVisible flip in the useEffect).
    if (isPartOfCloze && !renderClozeSlot && !isExerciseOver) {
      return renderHighlightedWord(word);
    }

    return renderTranslatableWord(word);
  }

  const renderedText = paragraphs.map((par, index) =>
    createElement(
      divType,
      { className: "textParagraph", key: index },
      <>
        {index === 0 && leftEllipsis && <>...</>}
        {renderWords(par.getWords())}
        {index === 0 && rightEllipsis && <>...</>}
      </>,
    ),
  );

  return (
    <ExerciseTargetEmphasis>
      <s.TranslatableText>{renderedText}</s.TranslatableText>
    </ExerciseTargetEmphasis>
  );
}
