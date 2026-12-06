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

function setup({ a0 = false, situations = HAD, suggested = [], subject = "", onChoose, kind } = {}) {
  const api = {
    getAudioLessonSituations: vi.fn((language, ok) => ok(situations)),
    hideAudioLessonSubject: vi.fn(),
    unhideAudioLessonSubject: vi.fn(),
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
        onChoose={onChoose}
        kind={kind}
      />
    );
  }
  render(<Harness />);
  return { api, subject: () => latest };
}

const pills = () => screen.queryAllByRole("radio").map((r) => r.textContent);

const openList = () => fireEvent.click(screen.getByText(/^Past situations/));

function setupChoosing(options) {
  const onChoose = vi.fn();
  const result = setup({ ...options, onChoose });
  return { ...result, onChoose };
}

describe("SituationPicker above A0, in the dialog", () => {
  const group = (name) => [...screen.getByRole("radiogroup", { name }).querySelectorAll("[role=radio]")].map((r) => r.textContent);

  it("opens on the current situation, in a field to edit", () => {
    const { subject } = setup({ subject: "at the doctor's" });
    const field = screen.getByPlaceholderText("A situation");
    expect(field.value).toBe("at the doctor's");
    fireEvent.change(field, { target: { value: "at the dentist's" } });
    expect(subject()).toBe("at the dentist's");
  });

  it("shows the suggested ones, and a link to the learner's own with their number, not the list", () => {
    setup({ suggested: ["at the pharmacy"] });
    expect(group("Suggested for you")).toEqual(["At the pharmacy"]);
    expect(screen.getByText("Past situations (2) ›")).toBeTruthy();
    expect(screen.queryByRole("radiogroup", { name: "Past situations" })).toBeNull();
  });

  it("with none saved, puts the suggestions first and the field under them", () => {
    setup({ suggested: ["at the pharmacy"] });
    const field = screen.getByPlaceholderText("Or write your own…");
    const suggestion = screen.getByRole("radio", { name: /At the pharmacy/ });
    expect(suggestion.compareDocumentPosition(field) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("with one saved, puts the field first, and keeps it there when cleared", () => {
    setup({ suggested: ["at the pharmacy"], subject: "at the doctor's" });
    const field = screen.getByPlaceholderText("A situation");
    fireEvent.change(field, { target: { value: "" } });
    const suggestion = screen.getByRole("radio", { name: /At the pharmacy/ });
    expect(screen.getByPlaceholderText("A situation").compareDocumentPosition(suggestion) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("does not suggest the situation already chosen", () => {
    setup({ suggested: ["at the pharmacy", "at the doctor's"], subject: "at the doctor's" });
    expect(group("Suggested for you")).toEqual(["At the pharmacy"]);
  });

  it("picks a suggestion with a tap", () => {
    const { subject } = setup({ suggested: ["at the pharmacy"] });
    fireEvent.click(screen.getByRole("radio", { name: /At the pharmacy/ }));
    expect(subject()).toBe("at the pharmacy");
  });

  it("with onChoose, a tap hands the suggestion over to be saved", () => {
    const { onChoose } = setupChoosing({ suggested: ["at the pharmacy"] });
    fireEvent.click(screen.getByRole("radio", { name: /At the pharmacy/ }));
    expect(onChoose).toHaveBeenCalledWith("at the pharmacy");
  });

  it("does not count a typed situation without lessons among the past ones", () => {
    setup({ subject: "talking to a nine year old" });
    expect(screen.getByText("Past situations (2) ›")).toBeTruthy();
  });

  it("with nothing to pick from, is the text field", () => {
    setup({ situations: [] });
    expect(screen.getByPlaceholderText("A situation")).toBeTruthy();
    expect(screen.queryByText(/Past situations/)).toBeNull();
  });
});

describe("SituationPicker above A0, the learner's situations", () => {
  const group = (name) => [...screen.getByRole("radiogroup", { name }).querySelectorAll("[role=radio]")].map((r) => r.textContent);

  it("lists the learner's, most recent first, and no topics", () => {
    setup({ suggested: ["at the pharmacy"] });
    openList();
    expect(group("Past situations")).toEqual(["At the doctor's3 lessons", "A job interview"]);
    expect(screen.queryByRole("radiogroup", { name: "Suggested for you" })).toBeNull();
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
    expect(group("Past situations")).toEqual(["Ordering a coffee13 lessons"]);
    expect(screen.getByRole("radio").getAttribute("aria-checked")).toBe("true");
  });

  it("picks one with a tap, saving the learner's own wording, and goes back to the dialog", () => {
    const { subject } = setup();
    openList();
    fireEvent.click(screen.getByRole("radio", { name: /At the doctor's/ }));
    expect(subject()).toBe("at the doctor's");
    expect(screen.getByRole("textbox").value).toBe("at the doctor's");
  });

  it("with onChoose, a tap hands it over to be saved", () => {
    const { onChoose } = setupChoosing();
    openList();
    fireEvent.click(screen.getByRole("radio", { name: /A job interview/ }));
    expect(onChoose).toHaveBeenCalledWith("a job interview");
  });

  it("goes back without changing anything", () => {
    const { subject } = setup({ subject: "a job interview" });
    openList();
    fireEvent.click(screen.getByText("‹ Back"));
    expect(subject()).toBe("a job interview");
    expect(screen.getByPlaceholderText("A situation").value).toBe("a job interview");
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
    expect(api.hideAudioLessonSubject).toHaveBeenCalledWith("da", "situation", "a job interview", null, expect.any(Function));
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
    expect(api.hideAudioLessonSubject.mock.calls.map((c) => c[2])).toEqual(["Ordering a coffee", "ordering coffee"]);
  });

  it("brings it back with Undo", () => {
    const { api } = setup();
    openList();
    remove("A job interview");
    fireEvent.click(screen.getByText("Undo"));
    expect(rows()).toEqual(["At the doctor's3 lessons", "A job interview"]);
    expect(api.unhideAudioLessonSubject).toHaveBeenCalledWith("da", "situation", "a job interview");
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
    api.hideAudioLessonSubject.mockImplementation((language, type, raw, ok, onError) => onError());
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

describe("SituationPicker for topics", () => {
  it("opens on the current topic, and lists only past topics", () => {
    setup({ kind: "topic", subject: "football", suggested: ["Cooking"] });
    expect(screen.getByPlaceholderText("A situation").value).toBe("football");
    expect(screen.getByRole("radio", { name: /Cooking/ })).toBeTruthy();
    fireEvent.click(screen.getByText("Past topics (1) ›"));
    const rows = [...screen.getByRole("radiogroup", { name: "Past topics" }).querySelectorAll("[role=radio]")];
    expect(rows.map((r) => r.textContent)).toEqual(["Football2 lessons"]);
  });

  it("removes a past topic as a topic: a situation with the same wording stays", () => {
    const { api } = setup({ kind: "topic" });
    fireEvent.click(screen.getByText("Past topics (1) ›"));
    fireEvent.click(screen.getByRole("button", { name: "Remove Football" }));
    expect(api.hideAudioLessonSubject).toHaveBeenCalledWith("da", "topic", "football", null, expect.any(Function));
  });
});

describe("SituationPicker at A0", () => {
  it("offers what the API suggested first, then the beginner list, not the learner's own", () => {
    setup({ a0: true, suggested: ["paying at the café"] });
    expect(pills()[0]).toBe("Paying at the café");
    expect(pills().some((p) => p.includes("Hello and introductions"))).toBe(true);
    expect(pills().some((p) => p.includes("doctor"))).toBe(false);
  });

  it("shows a suggestion from the beginner list as its row, with its emoji", () => {
    setup({ a0: true, suggested: ["asking the time"] });
    expect(pills()[0]).toBe("🕐 Asking the time");
  });
});
