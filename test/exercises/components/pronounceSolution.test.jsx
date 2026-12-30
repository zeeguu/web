import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import InteractiveExerciseText from "../../../src/reader/InteractiveExerciseText";
import { ClozeTranslatableText } from "../../../src/exercises/components/ClozeTranslatableText";

const token = (text, token_i, extra = {}) => ({ text, sent_i: 0, token_i, has_space: true, ...extra });

const speakOut = vi.fn();
const onSolutionFound = vi.fn();

function renderExercise(tokens, tokenIndex) {
  const interactiveText = new InteractiveExerciseText({
    tokenizedParagraphs: [[tokens]],
    api: { logUserActivity: vi.fn(), getOneTranslation: () => new Promise(() => {}) },
    zeeguuSpeech: { language: "es", speakOut },
    language: "es",
    expectedSolution: "en cambio",
    expectedPosition: { sentenceIndex: 0, tokenIndex, totalTokens: 2, contextOffset: 0 },
    onSolutionFound,
  });
  render(
    <ClozeTranslatableText
      interactiveText={interactiveText}
      translating={true}
      pronouncing={true}
      nonTranslatableWords="en cambio"
    />,
  );
}

const SENTENCE = [token("Ella", 0), token("en", 1), token("cambio", 2), token("duerme", 3)];

describe("Clicking the solution in a sentence", () => {
  beforeEach(() => vi.clearAllMocks());

  it.each(["en", "cambio"])("says the whole expression when '%s' is clicked", (clicked) => {
    renderExercise(SENTENCE, 1);
    fireEvent.click(screen.getByText(clicked));
    expect(onSolutionFound).toHaveBeenCalledTimes(1);
    expect(speakOut.mock.calls).toEqual([["en cambio"]]);
  });

  it("says it whole when the stored position no longer matches the text", () => {
    renderExercise(SENTENCE, 7);
    fireEvent.click(screen.getByText("cambio"));
    expect(speakOut.mock.calls).toEqual([["en cambio"]]);
  });

  it("says only the clicked word when it is not the solution", () => {
    renderExercise(SENTENCE, 1);
    fireEvent.click(screen.getByText("duerme"));
    expect(onSolutionFound).not.toHaveBeenCalled();
    expect(speakOut.mock.calls).toEqual([["duerme"]]);
  });
});
