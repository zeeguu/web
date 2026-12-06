import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { APIContext } from "../../src/contexts/APIContext";
import { UserContext } from "../../src/contexts/UserContext";
import DailyLessons from "../../src/pages/Settings/Pages/DailyLessons";

// As in Voices.test: RadioGroup's card styles do not parse in jsdom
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

function renderPage({ subscription, saveFails = false }) {
  const api = {
    getDailySubscription: vi.fn((lang, ok) => ok(subscription)),
    setDailySubscriptionEnabled: vi.fn((lang, enabled, ok, fail) => (saveFails ? fail() : ok?.())),
  };
  render(
    <MemoryRouter>
      <APIContext.Provider value={api}>
        <UserContext.Provider value={{ userDetails: { learned_language: "da" } }}>
          <DailyLessons />
        </UserContext.Provider>
      </APIContext.Provider>
    </MemoryRouter>,
  );
  return api;
}

describe("Settings > Daily lessons", () => {
  it("shows whether daily lessons are on", async () => {
    renderPage({ subscription: { lesson_type: "topic", enabled: true } });
    expect((await screen.findByRole("radio", { name: "Every day" })).checked).toBe(true);
  });

  it("turns them off with a tap", async () => {
    const api = renderPage({ subscription: { lesson_type: "topic", enabled: true } });
    fireEvent.click(await screen.findByRole("radio", { name: "Off" }));
    expect(api.setDailySubscriptionEnabled).toHaveBeenCalledWith("da", false, undefined, expect.any(Function));
    expect(screen.getByRole("radio", { name: "Off" }).checked).toBe(true);
  });

  it("puts the choice back and says so when it could not be saved", async () => {
    renderPage({ subscription: { lesson_type: "topic", enabled: false }, saveFails: true });
    fireEvent.click(await screen.findByRole("radio", { name: "Every day" }));
    await waitFor(() => expect(screen.getByRole("radio", { name: "Off" }).checked).toBe(true));
    expect(screen.getByText("Couldn't save this. Please try again.")).toBeTruthy();
  });

  it("sends a learner without daily lessons to the Listen page to set them up", async () => {
    renderPage({ subscription: { lesson_type: null, enabled: false } });
    expect((await screen.findByRole("link", { name: /Set them up/ })).getAttribute("href")).toBe("/daily-audio");
    expect(screen.queryByRole("radio")).toBeNull();
  });
});
