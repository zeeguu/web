import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { APIContext } from "../../src/contexts/APIContext";
import { UserContext } from "../../src/contexts/UserContext";
import Voices from "../../src/pages/Settings/Pages/Voices";

// As in AudioLessons.test: RadioGroup's card styles do not parse in jsdom
vi.mock("../../src/components/RadioGroup/RadioGroup", () => ({
  default: ({ options, selectedValue, onChange, optionValue, optionLabel, ariaLabel }) => (
    <div role="radiogroup" aria-label={ariaLabel}>
      {options.map((option) => (
        <label key={optionValue(option)}>
          <input
            type="radio"
            value={optionValue(option)}
            checked={selectedValue === optionValue(option)}
            onChange={onChange}
          />
          {optionLabel(option)}
        </label>
      ))}
    </div>
  ),
}));

function renderPage({ level, preferences }) {
  const api = { saveUserPreferences: vi.fn((prefs, ok) => ok?.()) };
  render(
    <MemoryRouter>
      <APIContext.Provider value={api}>
        <UserContext.Provider
          value={{
            userDetails: { name: "Ana", username: "ana", email: "a@example.com", learned_language: "da", da_cefr_level: level },
            setUserDetails: vi.fn(),
            // daily_goal_minutes: savePreferences saves only once they are loaded
            userPreferences: { daily_goal_minutes: "10", ...preferences },
            setUserPreferences: vi.fn(),
          }}
        >
          <Voices />
        </UserContext.Provider>
      </APIContext.Provider>
    </MemoryRouter>,
  );
  return api;
}

describe("Settings > Voices", () => {
  it("shows who the learner speaks as, and saves another at a tap", () => {
    const api = renderPage({ level: 0, preferences: { audio_lesson_character: "woman" } });
    expect(screen.getByRole("radio", { name: "A woman" }).checked).toBe(true);
    fireEvent.click(screen.getByRole("radio", { name: "A man" }));
    expect(api.saveUserPreferences.mock.calls[0][0]).toMatchObject({ audio_lesson_character: "man" });
  });

  it("with none chosen yet (or the old either), selects none", () => {
    renderPage({ level: 0, preferences: { audio_lesson_character: "either" } });
    expect(screen.getByRole("radio", { name: "A man" }).checked).toBe(false);
    expect(screen.getByRole("radio", { name: "A woman" }).checked).toBe(false);
  });

  it("shows it above A0 too: the learner may be A0 in another language", () => {
    renderPage({ level: 3, preferences: { audio_lesson_character: "woman" } });
    expect(screen.getByRole("radio", { name: "A woman" }).checked).toBe(true);
  });
});
