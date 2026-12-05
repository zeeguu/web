import { describe, it, expect, vi } from "vitest";
import { useState } from "react";
import { render, screen, fireEvent } from "@testing-library/react";

import { UserContext } from "../../src/contexts/UserContext";
import PaceDialog, { shortAnswerTime, shortRepetition } from "../../src/dailyAudio/PaceDialog";

// As GET audio_lesson_settings labels the steps above A0
const SETTINGS = {
  a0: false,
  answer_time: {
    value: "0",
    choices: ["3–6", "4–8", "5–10", "6–12", "7–14"].map((s, i) => ({ value: String(i - 2), label: `${s} seconds` })),
  },
  repetition: {
    value: "0",
    choices: ["once", "twice", "three times"].map((t, i) => ({ value: String(i - 1), label: `each answer said ${t}` })),
  },
};

function setup(settings = SETTINGS, preferences = { daily_goal_minutes: "10" }, saves = true) {
  const api = { saveUserPreferences: vi.fn((prefs, ok, fail) => (saves ? ok?.() : fail?.())) };
  function Harness() {
    const [current, setCurrent] = useState(settings);
    const [prefs, setPrefs] = useState(preferences);
    return (
      <UserContext.Provider value={{ userPreferences: prefs, setUserPreferences: setPrefs }}>
        <PaceDialog api={api} settings={current} setSettings={setCurrent} onDismiss={vi.fn()} />
      </UserContext.Provider>
    );
  }
  render(<Harness />);
  return api;
}

describe("PaceDialog", () => {
  it("offers the steps as short pills, the unit in the heading", () => {
    setup();
    const answer = screen.getByRole("radiogroup", { name: "Time to answer, in seconds" });
    expect([...answer.querySelectorAll("[role=radio]")].map((r) => r.textContent)).toEqual([
      "3–6", "4–8", "5–10", "6–12", "7–14",
    ]);
    expect(screen.getByRole("radio", { name: "Twice" }).getAttribute("aria-checked")).toBe("true");
  });

  it("saves a step at once, and shows it chosen", () => {
    const api = setup();
    fireEvent.click(screen.getByRole("radio", { name: "6–12" }));
    expect(api.saveUserPreferences).toHaveBeenCalledWith({ audio_lesson_answer_time: "1" }, expect.any(Function), expect.any(Function));
    expect(screen.getByRole("radio", { name: "6–12" }).getAttribute("aria-checked")).toBe("true");
  });

  it("puts the step back when the save fails", () => {
    setup(SETTINGS, { daily_goal_minutes: "10" }, false);
    fireEvent.click(screen.getByRole("radio", { name: "6–12" }));
    expect(screen.getByRole("radio", { name: "5–10" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("alert").textContent).toMatch(/Could not save/);
  });

  it("does not show a step chosen when nothing could be sent", () => {
    const api = setup(SETTINGS, null);
    fireEvent.click(screen.getByRole("radio", { name: "6–12" }));
    expect(api.saveUserPreferences).not.toHaveBeenCalled();
    expect(screen.getByRole("radio", { name: "5–10" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("alert")).toBeTruthy();
  });

  it("at A0 also offers the lesson length", () => {
    setup({ ...SETTINGS, a0: true }, { daily_goal_minutes: "10", audio_lesson_minutes: "15" });
    expect(screen.getByRole("radio", { name: "15" }).getAttribute("aria-checked")).toBe("true");
  });
});

describe("short labels", () => {
  it("shortens the API's wording", () => {
    expect(shortAnswerTime("5–10 seconds")).toBe("5–10");
    expect(shortRepetition("each answer said three times")).toBe("Three times");
    expect(shortRepetition("each new word comes back 5 times")).toBe("5 times");
  });
});
