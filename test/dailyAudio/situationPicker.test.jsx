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

describe("SituationPicker above A0", () => {
  it("lists the suggested situations, then the ones had, most recent first, and no topics", () => {
    setup({ suggested: ["at the pharmacy"] });
    expect(pills()).toEqual(["At the pharmacy", "At the doctor's3 lessons", "A job interview"]);
  });

  it("puts the current situation first, checked", () => {
    setup({ suggested: ["at the pharmacy"], subject: "a job interview" });
    expect(pills()[0]).toBe("A job interview");
    const checked = screen.getAllByRole("radio").filter((r) => r.getAttribute("aria-checked") === "true");
    expect(checked.map((r) => r.textContent)).toEqual(["A job interview"]);
  });

  it("checks the current situation when saved in another case or wording merged into its row", () => {
    setup({
      situations: [
        { raw_suggestion: "Ordering a coffee", canonical_suggestion: "ordering coffee", lesson_type: "situation", lessons: 6 },
        { raw_suggestion: "ordering coffee", canonical_suggestion: "ordering coffee", lesson_type: "situation", lessons: 7 },
      ],
      subject: "ordering coffee",
    });
    expect(pills()).toEqual(["Ordering a coffee13 lessons"]);
    expect(screen.getByRole("radio").getAttribute("aria-checked")).toBe("true");
  });

  it("shows the current one, then three more, and the rest on More situations", () => {
    const many = ["a", "b", "c", "d", "e"].map((x) => ({ raw_suggestion: `situation ${x}`, lesson_type: "situation", lessons: 1 }));
    setup({ situations: many, subject: "situation e" });
    expect(pills()).toEqual(["Situation e", "Situation a", "Situation b", "Situation c"]);
    fireEvent.click(screen.getByText("More situations"));
    expect(pills()).toHaveLength(5);
  });

  it("picks one with a tap, saving the learner's own wording", () => {
    const { subject } = setup();
    fireEvent.click(screen.getByRole("radio", { name: /At the doctor's/ }));
    expect(subject()).toBe("at the doctor's");
  });

  it("shows a situation the learner typed and never had, checked", () => {
    setup({ subject: "returning a parcel" });
    expect(pills()[0]).toBe("Returning a parcel");
    expect(screen.getAllByRole("radio")[0].getAttribute("aria-checked")).toBe("true");
  });

  it("with nothing to pick from, is the text field", () => {
    setup({ situations: [] });
    expect(screen.queryAllByRole("radio")).toEqual([]);
    expect(screen.getByPlaceholderText("A situation")).toBeTruthy();
    expect(screen.queryByText("New situation")).toBeNull();
  });

  it("types their own from the list, and goes back", () => {
    setup({ subject: "at the doctor's" });
    fireEvent.click(screen.getByText("New situation"));
    expect(screen.getByPlaceholderText("A situation")).toBeTruthy();
    fireEvent.click(screen.getByText("← Back to the list"));
    expect(screen.getByRole("radio", { name: /At the doctor's/ }).getAttribute("aria-checked")).toBe("true");
  });
});

describe("SituationPicker above A0, removing situations", () => {
  const remove = (name) => fireEvent.click(screen.getByRole("button", { name: `Remove ${name}` }));

  it("shows no ✕ until Edit, which becomes Done", () => {
    setup();
    expect(screen.queryAllByRole("button", { name: /^Remove/ })).toEqual([]);
    fireEvent.click(screen.getByText("Edit"));
    expect(screen.getAllByRole("button", { name: /^Remove/ })).toHaveLength(2);
    fireEvent.click(screen.getByText("Done"));
    expect(screen.queryAllByRole("button", { name: /^Remove/ })).toEqual([]);
  });

  it("removes a row at once, and hides it in that language", () => {
    const { api } = setup();
    fireEvent.click(screen.getByText("Edit"));
    remove("A job interview");
    expect(pills()).toEqual(["At the doctor's3 lessons"]);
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
    fireEvent.click(screen.getByText("Edit"));
    remove("Ordering a coffee");
    expect(api.hideAudioLessonSituation.mock.calls.map((c) => c[1])).toEqual(["Ordering a coffee", "ordering coffee"]);
  });

  it("brings it back with Undo", () => {
    const { api } = setup();
    fireEvent.click(screen.getByText("Edit"));
    remove("A job interview");
    fireEvent.click(screen.getByText("Undo"));
    expect(pills()).toEqual(["At the doctor's3 lessons", "A job interview"]);
    expect(api.unhideAudioLessonSituation).toHaveBeenCalledWith("da", "a job interview");
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("removing the selected one only unselects it, and Undo selects it again", () => {
    const { subject } = setup({ subject: "at the doctor's" });
    fireEvent.click(screen.getByText("Edit"));
    remove("At the doctor's");
    expect(subject()).toBe("");
    expect(screen.queryAllByRole("radio").filter((r) => r.getAttribute("aria-checked") === "true")).toEqual([]);
    fireEvent.click(screen.getByText("Undo"));
    expect(subject()).toBe("at the doctor's");
  });

  it("puts a row back when the API could not hide it", () => {
    const { api } = setup();
    api.hideAudioLessonSituation.mockImplementation((language, raw, ok, onError) => onError());
    fireEvent.click(screen.getByText("Edit"));
    remove("A job interview");
    expect(pills()).toContain("A job interview");
  });

  it("removing the last one leaves an empty list, not the text field", () => {
    setup({ situations: [HAD[0]] });
    fireEvent.click(screen.getByText("Edit"));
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
