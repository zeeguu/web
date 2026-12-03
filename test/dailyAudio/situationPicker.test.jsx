import { describe, it, expect, vi } from "vitest";
import { useState } from "react";
import { render, screen, fireEvent } from "@testing-library/react";

import SituationPicker from "../../src/dailyAudio/SituationPicker";

// As GET audio_lesson_situations sends them: most recent first
const HAD = [
  { raw_suggestion: "at the doctor's", lesson_type: "situation", lessons: 3 },
  { raw_suggestion: "football", lesson_type: "topic", lessons: 2 },
  { raw_suggestion: "a job interview", lesson_type: "situation", lessons: 1 },
];

function setup({ a0 = false, situations = HAD, suggested = [], subject = "" } = {}) {
  const api = {
    getAudioLessonSituations: vi.fn((language, ok) => ok(situations)),
    hideAudioLessonSituation: vi.fn(),
    unhideAudioLessonSituation: vi.fn(),
  };
  let latest = subject;
  function Harness() {
    const [value, setValue] = useState(subject);
    latest = value;
    return (
      <SituationPicker
        api={api}
        language="da"
        a0={a0}
        suggested={suggested}
        subject={value}
        setSubject={setValue}
        placeholder="A situation"
      />
    );
  }
  render(<Harness />);
  return { api, subject: () => latest };
}

const pills = () => screen.queryAllByRole("radio").map((r) => r.textContent);

const openList = () => fireEvent.click(screen.getByText(/^Choose (another|a) situation/));

describe("SituationPicker above A0, in the dialog", () => {
  it("shows the current situation whole, and no list", () => {
    setup({ subject: "at the doctor's" });
    expect(screen.getByText("At the doctor's")).toBeTruthy();
    expect(screen.getByText("Choose another situation ›")).toBeTruthy();
    expect(screen.queryAllByRole("radio")).toEqual([]);
  });

  it("says when none is chosen yet", () => {
    setup();
    expect(screen.getByText("No situation chosen yet")).toBeTruthy();
    expect(screen.getByText("Choose a situation ›")).toBeTruthy();
  });

  it("shows a situation the learner typed and never had", () => {
    setup({ subject: "returning a parcel" });
    expect(screen.getByText("Returning a parcel")).toBeTruthy();
  });

  it("with nothing to pick from, is the text field", () => {
    setup({ situations: [] });
    expect(screen.getByPlaceholderText("A situation")).toBeTruthy();
    expect(screen.queryByText(/Choose/)).toBeNull();
  });
});

describe("SituationPicker above A0, choosing another", () => {
  const group = (name) => [...screen.getByRole("radiogroup", { name }).querySelectorAll("[role=radio]")].map((r) => r.textContent);

  it("lists the suggested ones, then the learner's, most recent first, and no topics", () => {
    setup({ suggested: ["at the pharmacy"] });
    openList();
    expect(group("Suggested for you")).toEqual(["At the pharmacy"]);
    expect(group("Yours")).toEqual(["At the doctor's3 lessons", "A job interview"]);
  });

  it("checks the current one, also when saved in another wording merged into its row", () => {
    setup({
      situations: [
        { raw_suggestion: "Ordering a coffee", canonical_suggestion: "ordering coffee", lesson_type: "situation", lessons: 6 },
        { raw_suggestion: "ordering coffee", canonical_suggestion: "ordering coffee", lesson_type: "situation", lessons: 7 },
      ],
      subject: "ordering coffee",
    });
    openList();
    expect(group("Yours")).toEqual(["Ordering a coffee13 lessons"]);
    expect(screen.getByRole("radio").getAttribute("aria-checked")).toBe("true");
  });

  it("picks one with a tap, saving the learner's own wording, and goes back to the dialog", () => {
    const { subject } = setup();
    openList();
    fireEvent.click(screen.getByRole("radio", { name: /At the doctor's/ }));
    expect(subject()).toBe("at the doctor's");
    expect(screen.getByText("Choose another situation ›")).toBeTruthy();
  });

  it("goes back without changing anything", () => {
    const { subject } = setup({ subject: "a job interview" });
    openList();
    fireEvent.click(screen.getByText("‹ Back"));
    expect(subject()).toBe("a job interview");
    expect(screen.getByText("A job interview")).toBeTruthy();
  });

  it("types a new one, and goes back to the list", () => {
    setup({ subject: "at the doctor's" });
    openList();
    fireEvent.click(screen.getByText("+ New situation"));
    expect(screen.getByPlaceholderText("A situation")).toBeTruthy();
    fireEvent.click(screen.getByText("← Back to the list"));
    expect(screen.getByRole("radio", { name: /At the doctor's/ }).getAttribute("aria-checked")).toBe("true");
  });
});

describe("SituationPicker above A0, removing situations", () => {
  const remove = (name) => fireEvent.click(screen.getByRole("button", { name: `Remove ${name}` }));
  const rows = () => screen.queryAllByRole("radio").map((r) => r.textContent);

  it("has a ✕ on the learner's own, none on suggestions", () => {
    setup({ suggested: ["at the pharmacy"] });
    openList();
    expect(screen.getAllByRole("button", { name: /^Remove/ }).map((b) => b.getAttribute("aria-label"))).toEqual([
      "Remove At the doctor's",
      "Remove A job interview",
    ]);
  });

  it("removes a row at once, and hides it in that language", () => {
    const { api } = setup();
    openList();
    remove("A job interview");
    expect(rows()).toEqual(["At the doctor's3 lessons"]);
    expect(api.hideAudioLessonSituation).toHaveBeenCalledWith("da", "a job interview", null, expect.any(Function));
    expect(screen.getByRole("status").textContent).toContain("Removed");
  });

  it("hides every wording merged into the row", () => {
    const { api } = setup({
      situations: [
        { raw_suggestion: "Ordering a coffee", canonical_suggestion: "ordering coffee", lesson_type: "situation", lessons: 6 },
        { raw_suggestion: "ordering coffee", canonical_suggestion: "ordering coffee", lesson_type: "situation", lessons: 7 },
      ],
    });
    openList();
    remove("Ordering a coffee");
    expect(api.hideAudioLessonSituation.mock.calls.map((c) => c[1])).toEqual(["Ordering a coffee", "ordering coffee"]);
  });

  it("brings it back with Undo", () => {
    const { api } = setup();
    openList();
    remove("A job interview");
    fireEvent.click(screen.getByText("Undo"));
    expect(rows()).toEqual(["At the doctor's3 lessons", "A job interview"]);
    expect(api.unhideAudioLessonSituation).toHaveBeenCalledWith("da", "a job interview");
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("removing the selected one only unselects it, and Undo selects it again", () => {
    const { subject } = setup({ subject: "at the doctor's" });
    openList();
    remove("At the doctor's");
    expect(subject()).toBe("");
    fireEvent.click(screen.getByText("Undo"));
    expect(subject()).toBe("at the doctor's");
  });

  it("puts a row back when the API could not hide it", () => {
    const { api } = setup();
    api.hideAudioLessonSituation.mockImplementation((language, raw, ok, onError) => onError());
    openList();
    remove("A job interview");
    expect(rows()).toContain("A job interview");
  });

  it("removing the last one leaves an empty list, not the text field", () => {
    setup({ situations: [HAD[0]] });
    openList();
    remove("At the doctor's");
    expect(screen.queryAllByRole("radio")).toEqual([]);
    expect(screen.queryByPlaceholderText("A situation")).toBeNull();
    expect(screen.getByText("Undo")).toBeTruthy();
  });
});

describe("SituationPicker at A0", () => {
  it("offers what the API suggested first, then the beginner list, not the learner's own", () => {
    setup({ a0: true, suggested: ["paying at the café"] });
    expect(pills()[0]).toBe("paying at the café");
    expect(pills().some((p) => p.includes("Hello and introductions"))).toBe(true);
    expect(pills().some((p) => p.includes("doctor"))).toBe(false);
  });

  it("shows a suggestion from the beginner list as its pill, with its emoji", () => {
    setup({ a0: true, suggested: ["asking the time"] });
    expect(pills()[0]).toBe("🕐 Asking the time");
  });
});
