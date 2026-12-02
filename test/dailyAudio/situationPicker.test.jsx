import { describe, it, expect, vi } from "vitest";
import { useState } from "react";
import { render, screen, fireEvent } from "@testing-library/react";

import SituationPicker, { ownSituations } from "../../src/dailyAudio/SituationPicker";

// As GET audio_lesson_situations sends them: most recent first
const HAD = [
  { raw_suggestion: "at the doctor's", lesson_type: "situation", lessons: 3 },
  { raw_suggestion: "football", lesson_type: "topic", lessons: 2 },
  { raw_suggestion: "a job interview", lesson_type: "situation", lessons: 1 },
];

function setup({ a0 = false, situations = HAD, suggested = [], subject = "" } = {}) {
  const api = { getAudioLessonSituations: vi.fn((language, ok) => ok(situations)) };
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
  it("offers the suggested situations, then the ones had, most recent first, and no topics", () => {
    setup({ suggested: ["at the pharmacy"] });
    expect(pills()).toEqual(["at the pharmacy", "at the doctor's · 3", "a job interview · 1"]);
  });

  it("puts the current situation first, selected", () => {
    setup({ suggested: ["at the pharmacy"], subject: "a job interview" });
    expect(pills()[0]).toBe("a job interview · 1");
    expect(screen.getAllByRole("radio")[0].getAttribute("aria-checked")).toBe("true");
  });

  it("picks one with a tap", () => {
    const { subject } = setup();
    fireEvent.click(screen.getByRole("radio", { name: /at the doctor's/ }));
    expect(subject()).toBe("at the doctor's");
  });

  it("shows a situation the learner typed and never had as their own pill", () => {
    setup({ subject: "returning a parcel" });
    expect(pills()[0]).toBe("✏️ returning a parcel");
  });

  it("with nothing to pick from, is the text field", () => {
    setup({ situations: [] });
    expect(screen.queryAllByRole("radio")).toEqual([]);
    expect(screen.getByPlaceholderText("A situation")).toBeTruthy();
    expect(screen.queryByText("Type your own")).toBeNull();
  });

  it("types their own from the pills, and goes back", () => {
    setup({ subject: "at the doctor's" });
    fireEvent.click(screen.getByText("Type your own"));
    expect(screen.getByPlaceholderText("A situation")).toBeTruthy();
    fireEvent.click(screen.getByText("← Back to the list"));
    expect(screen.getByRole("radio", { name: /at the doctor's/ }).getAttribute("aria-checked")).toBe("true");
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

describe("ownSituations", () => {
  it("goes by the canonical wording where the learner's is missing, and skips one with neither", () => {
    const had = [
      { raw_suggestion: null, canonical_suggestion: "at the bank", lesson_type: "situation", lessons: 1 },
      { raw_suggestion: null, canonical_suggestion: null, lesson_type: "situation", lessons: 1 },
    ];
    expect(ownSituations([], had).map((s) => s.value)).toEqual(["at the bank"]);
  });

  it("leaves out topics, and everything from an API without lesson_type", () => {
    expect(ownSituations([], [{ raw_suggestion: "football", lessons: 2 }])).toEqual([]);
  });

  it("lists a suggestion already had once", () => {
    expect(ownSituations(["at the doctor's"], HAD).map((s) => s.value)).toEqual(["at the doctor's", "a job interview"]);
  });
});
