import React from "react";
import ClearableInput from "../components/ClearableInput";
import SituationPicker from "./SituationPicker";
import { suggestionsFor } from "./starterSubjects";
import { MAX_SUGGESTION_LENGTH, SUGGESTION_TYPES } from "./suggestionTypes";
import { zeeguuOrange } from "../components/colors";
import { SuggestionWrapper, PillRow, SelectablePill, DescriptionText, InputArea } from "./SuggestionSelector.sc";

// Kept in their own module so SituationPicker can use them without importing
// this component, which imports it.
export { MAX_SUGGESTION_LENGTH, SUGGESTION_TYPES };

// The UI pills use friendly keys ("auto"); the backend / preference store
// the canonical lesson_type ("three_words_lesson"). Convert at the boundary.
const PILL_TO_BACKEND = { auto: "three_words_lesson", topic: "topic", situation: "situation" };

export const pillToBackend = (pillKey) => PILL_TO_BACKEND[pillKey] || "three_words_lesson";

export const backendToPill = (lessonType) =>
  lessonType === "topic" || lessonType === "situation" ? lessonType : "auto";

/**
 * Pure controlled selector. The parent owns the (suggestionType, suggestion)
 * state and is responsible for persistence — this component just renders the
 * pills + description + input and reports changes upward. A situation is
 * picked with SituationPicker, at every level (situationPicker: its api,
 * language, a0 and suggested), and so is a topic (its past ones).
 */
export default function SuggestionSelector({
  suggestionType,
  setSuggestionType,
  suggestion,
  setSuggestion,
  autoDisabled,
  types = Object.keys(SUGGESTION_TYPES),
  placeholder,
  situationPicker,
}) {
  const selectType = (key) => {
    if (suggestionType === key) return;
    // Only switch the type — the parent keeps a per-type subject, so it supplies
    // the right text for whichever pill is selected (and clears nothing).
    setSuggestionType(key);
  };

  return (
    <SuggestionWrapper>
      {/* With a single type there is nothing to choose: no pills. */}
      {types.length > 1 && (
        <PillRow role="radiogroup" aria-label="Daily lesson type">
          {types.map((key) => (
            <SelectablePill
              key={key}
              type="button"
              $selected={suggestionType === key}
              role="radio"
              aria-checked={suggestionType === key}
              onClick={() => selectType(key)}
            >
              {SUGGESTION_TYPES[key].label}
            </SelectablePill>
          ))}
        </PillRow>
      )}

      {/* Vocabulary has no subject to type, so it shows the one explanatory
          line in place of the input. Topic/Situation show only the input — its
          placeholder carries the explanation, so there's never a second text. */}
      {suggestionType === "auto" ? (
        <>
          <DescriptionText>{SUGGESTION_TYPES.auto.description}</DescriptionText>
          {autoDisabled && (
            <small
              style={{
                display: "block",
                color: "var(--text-secondary)",
                fontSize: "0.85em",
                lineHeight: 1.45,
                marginTop: "0.5rem",
                paddingLeft: "0.75rem",
                borderLeft: `3px solid ${zeeguuOrange}`,
              }}
            >
              Vocabulary lessons need words on your study list — add a few first.
            </small>
          )}
        </>
      ) : (suggestionType === "situation" || suggestionType === "topic") && situationPicker ? (
        // Topics in the same picker. Above A0 the suggestions are the API's,
        // else fixed starters (starterSubjects.js); A0 has its own list.
        <SituationPicker
          key={suggestionType}
          {...situationPicker}
          kind={suggestionType}
          a0={suggestionType === "situation" && situationPicker.a0}
          suggested={
            suggestionType === "situation" && situationPicker.a0
              ? situationPicker.suggested
              : suggestionsFor(suggestionType, situationPicker.suggested)
          }
          subject={suggestion}
          setSubject={setSuggestion}
          placeholder={placeholder || SUGGESTION_TYPES[suggestionType].placeholder}
        />
      ) : (
        <InputArea>
          <ClearableInput
            placeholder={placeholder || SUGGESTION_TYPES[suggestionType]?.placeholder || ""}
            maxLength={MAX_SUGGESTION_LENGTH}
            value={suggestion}
            onChange={(e) => setSuggestion(e.target.value.replace(/\n/g, " "))}
            onClear={() => setSuggestion("")}
          />
        </InputArea>
      )}
    </SuggestionWrapper>
  );
}
