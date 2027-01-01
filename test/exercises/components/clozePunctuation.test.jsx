import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import InteractiveText from "../../../src/reader/InteractiveText";
import { ClozeWrapper } from "../../../src/reader/TranslatableText.sc";
import { adaptExerciseBookmark } from "../../../src/exercises/utils/exerciseBookmarkAdapter";
import { ClozeTranslatableText } from "../../../src/exercises/components/ClozeTranslatableText";

// "Soldaten bærer et våben, når han er på vagt."
const TOKENS = ["Soldaten", "bærer", "et", "våben", ",", "når", "han", "er", "på", "vagt", "."].map((text, i, all) => ({
  text,
  sent_i: 0,
  token_i: i,
  is_punct: /^[.,]$/.test(text),
  has_space: !/^[.,]$/.test(all[i + 1] ?? ","),
}));

function renderCloze(answerWords, previousBookmarks = []) {
  const interactiveText = new InteractiveText({
    tokenizedParagraphs: [[TOKENS]],
    api: {},
    previousBookmarks,
    language: "da",
    zeeguuSpeech: {},
  });
  const ids = interactiveText
    .getParagraphs()[0]
    .getWords()
    .filter((w) => answerWords.includes(w.word))
    .map((w) => w.id);
  return render(
    <ClozeTranslatableText
      interactiveText={interactiveText}
      clozeWordIds={ids}
      renderClozeSlot={(id) => <ClozeWrapper key={id} data-testid="slot">____</ClozeWrapper>}
    />,
  );
}

const lineGroupOf = (element) => element.closest("z-tag")?.parentElement ?? element.parentElement;

describe("Punctuation after the cloze slot", () => {
  it.each([[["våben"]], [["et", "våben"]]])("stays on the slot's line when the answer is %j", (answer) => {
    renderCloze(answer);
    const group = lineGroupOf(screen.getByTestId("slot"));
    expect(group.textContent.trim()).toBe("____,");
    expect(getComputedStyle(group).whiteSpace).toBe("nowrap");
  });

  // In an exercise the answer's bookmark fuses its words into one.
  it("has no gap before it when the answer is a fused expression", () => {
    const bookmark = {
      id: 1,
      from: "et våben",
      to: "a weapon",
      context_tokenized: [[TOKENS]],
      t_sentence_i: 0,
      t_token_i: 2,
      t_total_token: 2,
    };
    renderCloze(["et våben"], [adaptExerciseBookmark(bookmark)]);
    const slot = screen.getByTestId("slot");
    expect(lineGroupOf(slot).textContent.trim()).toBe("____,");
    expect(getComputedStyle(slot).marginRight).toMatch(/^0(px)?$/);
  });

  it("stays on the line of an ordinary word too", () => {
    renderCloze(["et", "våben"]);
    expect(lineGroupOf(screen.getByText("vagt")).textContent.trim()).toBe("vagt.");
  });

  it("renders one slot and none of the answer's words", () => {
    const { container } = renderCloze(["et", "våben"]);
    expect(container.textContent).toBe("Soldaten bærer ____, når han er på vagt.");
  });
});
