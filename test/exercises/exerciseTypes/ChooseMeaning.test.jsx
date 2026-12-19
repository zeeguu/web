import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("../../../src/exercises/utils/useInteractiveTextForBookmark.js", () => ({
  useInteractiveTextForBookmark: () => ({}),
}));
vi.mock("../../../src/exercises/utils/useExerciseLifecycle.js", () => ({
  useExerciseLifecycle: () => {},
}));
vi.mock("../../../src/exercises/components/ContextWithExchange.js", () => ({
  default: () => <p>the context</p>,
}));

import { SpeechContext } from "../../../src/contexts/SpeechContext";
import { APIContext } from "../../../src/contexts/APIContext";
import ListenChooseMeaning from "../../../src/exercises/exerciseTypes/listenChooseMeaning/ListenChooseMeaning";
import ReadChooseMeaning from "../../../src/exercises/exerciseTypes/listenChooseMeaning/ReadChooseMeaning";

// A0, levels 1 and 2: the word heard, then the word read; three meanings to
// choose from, and the line it came from only after the answer.
const words = [
  { id: 1, from: "kaffe", to: "coffee", context: "En kaffe, tak." },
  { id: 2, from: "tak", to: "thanks", context: "En kaffe, tak." },
  { id: 3, from: "hej", to: "hello", context: "Hej!" },
];

function show(Exercise, { isExerciseOver = false, notifyCorrectAnswer = () => {} } = {}) {
  const speech = { speakOut: vi.fn(() => Promise.resolve()) };
  render(
    <APIContext.Provider value={{}}>
      <SpeechContext.Provider value={speech}>
        <Exercise
          bookmarksToStudy={words}
          setExerciseType={() => {}}
          resetSubSessionTimer={() => {}}
          notifyCorrectAnswer={notifyCorrectAnswer}
          notifyIncorrectAnswer={() => {}}
          setIsCorrect={() => {}}
          isExerciseOver={isExerciseOver}
        />
      </SpeechContext.Provider>
    </APIContext.Provider>,
  );
  return speech;
}

describe("ReadChooseMeaning", () => {
  it("shows the word written, without playing it, and three meanings", () => {
    const speech = show(ReadChooseMeaning);
    expect(screen.getByText("Read, and choose what it means")).toBeTruthy();
    expect(screen.getByText("kaffe")).toBeTruthy();
    expect(speech.speakOut).not.toHaveBeenCalled();
    for (const meaning of ["coffee", "thanks", "hello"])
      expect(screen.getByRole("button", { name: meaning })).toBeTruthy();
    expect(screen.queryByText("the context")).toBeNull();
  });

  it("counts the right meaning", async () => {
    const notifyCorrectAnswer = vi.fn();
    show(ReadChooseMeaning, { notifyCorrectAnswer });
    await userEvent.click(screen.getByRole("button", { name: "coffee" }));
    expect(notifyCorrectAnswer).toHaveBeenCalledWith(words[0]);
  });

  it("shows the line the word came from once answered", () => {
    show(ReadChooseMeaning, { isExerciseOver: true });
    expect(screen.getByText("the context")).toBeTruthy();
  });
});

describe("ListenChooseMeaning", () => {
  it("plays the word and does not write it", () => {
    const speech = show(ListenChooseMeaning);
    expect(screen.getByText("Listen, and choose what it means")).toBeTruthy();
    expect(speech.speakOut).toHaveBeenCalledWith("kaffe");
    expect(screen.queryByText("kaffe")).toBeNull();
  });
});
