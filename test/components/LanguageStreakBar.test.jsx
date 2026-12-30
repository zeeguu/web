import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, act, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import LanguageStreakBar from "../../src/components/LanguageStreakBar";
import { APIContext } from "../../src/contexts/APIContext";
import { UserContext } from "../../src/contexts/UserContext";
import { playStreakChime } from "../../src/utils/chimes";
import { toast } from "react-toastify";

vi.mock("../../src/utils/chimes", () => ({ playStreakChime: vi.fn() }));
vi.mock("react-toastify", () => ({ toast: vi.fn() }));

/**
 * A language switch is applied only once the server has saved it, so the bar
 * says it is working on it -- but only when the save is slow enough to notice.
 */
describe("LanguageStreakBar while switching", () => {
  afterEach(() => vi.useRealTimers());

  function renderBar(logged = []) {
    const saves = [];
    const api = {
      logUserActivity: (...args) => logged.push(args),
      getAllLanguageStreaks: (cb) =>
        cb([
          { code: "da", language: "Danish", daily_streak: 1, practiced_today: false },
          { code: "bg", language: "Bulgarian", daily_streak: 1, practiced_today: true },
        ]),
      saveUserDetails: (details, onError, onSuccess) => saves.push({ onError, onSuccess }),
      getUserDetails: () => new Promise(() => {}),
    };
    const userDetails = { learned_language: "da" };
    render(
      <MemoryRouter initialEntries={["/practice"]}>
        <APIContext.Provider value={api}>
          <UserContext.Provider value={{ userDetails, setUserDetails: () => {} }}>
            <LanguageStreakBar />
          </UserContext.Provider>
        </APIContext.Provider>
      </MemoryRouter>,
    );
    return saves;
  }

  it("shows no spinner when the save is quick", () => {
    vi.useFakeTimers();
    const saves = renderBar();

    fireEvent.click(screen.getByTitle("Bulgarian"));
    act(() => vi.advanceTimersByTime(100));
    act(() => saves[0].onError());
    act(() => vi.advanceTimersByTime(1000));

    expect(screen.queryByRole("status")).toBeNull();
  });

  it("puts a spinner in the chosen flag's place while the server is slow", () => {
    vi.useFakeTimers();
    const saves = renderBar();

    fireEvent.click(screen.getByTitle("Bulgarian"));
    expect(screen.queryByRole("status")).toBeNull();
    act(() => vi.advanceTimersByTime(400));

    expect(screen.getByRole("status")).toHaveAccessibleName("Switching to Bulgarian");
    expect(screen.queryByAltText("Bulgarian")).toBeNull();
    expect(screen.getByAltText("Danish")).toBeTruthy();

    act(() => saves[0].onError());
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.getByAltText("Bulgarian")).toBeTruthy();
  });

  it("logs a tap on a language with where the day stood", () => {
    const logged = [];
    renderBar(logged);

    fireEvent.click(screen.getByTitle("Bulgarian"));

    const [event, articleId, value, details] = logged[0];
    expect([event, articleId, value]).toEqual(["STREAK_BAR_TAPPED", "", "bg"]);
    expect(JSON.parse(details)).toEqual({ current: false, practiced_today: true, ms_to_streak: null, streak: 1 });
  });
});

describe("LanguageStreakBar with the streak count hidden", () => {
  function renderBar(userPreferences) {
    const api = {
      logUserActivity: () => {},
      getAllLanguageStreaks: (cb) =>
        cb([{ code: "da", language: "Danish", daily_streak: 7, practiced_today: true }]),
    };
    render(
      <MemoryRouter initialEntries={["/practice"]}>
        <APIContext.Provider value={api}>
          <UserContext.Provider value={{ userDetails: { learned_language: "da" }, userPreferences }}>
            <LanguageStreakBar />
          </UserContext.Provider>
        </APIContext.Provider>
      </MemoryRouter>,
    );
  }

  it("shows the number by default", () => {
    renderBar({ daily_goal_minutes: "10" });
    expect(screen.getByText("7")).toBeTruthy();
  });

  it("keeps the flag and flame but drops the number when show_streak_count is false", () => {
    renderBar({ daily_goal_minutes: "10", show_streak_count: "false" });
    expect(screen.queryByText("7")).toBeNull();
    expect(screen.getByAltText("Danish")).toBeTruthy();
  });
});

/**
 * The toast draws the eye to the bar, then the medal is seared there; while the
 * bar is out of sight the medal waits for it.
 */
describe("LanguageStreakBar when the daily goal is reached", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    localStorage.clear();
  });
  afterEach(() => vi.useRealTimers());

  const rings = () => screen.queryAllByRole("progressbar").length;

  function renderAndReachGoal(hidden, { alreadyReached = false } = {}) {
    let practiced = alreadyReached;
    const api = {
      logUserActivity: () => {},
      getAllLanguageStreaks: (cb) =>
        cb([
          {
            code: "da",
            language: "Danish",
            daily_streak: 6,
            practiced_today: practiced,
            ms_to_streak: practiced ? 0 : 10_000,
            last_practiced_date: practiced ? "2026-12-30" : "2026-12-29",
          },
        ]),
    };
    const user = { userDetails: { learned_language: "da" }, userPreferences: { daily_goal_minutes: "5" } };
    const bar = (isHidden) => (
      <MemoryRouter>
        <APIContext.Provider value={api}>
          <UserContext.Provider value={user}>
            <LanguageStreakBar hidden={isHidden} />
          </UserContext.Provider>
        </APIContext.Provider>
      </MemoryRouter>
    );
    const { rerender, unmount } = render(bar(hidden));
    practiced = true;
    if (!alreadyReached) act(() => vi.advanceTimersByTime(5_000));
    return { setHidden: (isHidden) => rerender(bar(isHidden)), unmount };
  }

  it("shows the toast, then sears the medal with the chime", () => {
    renderAndReachGoal(false);
    expect(toast).toHaveBeenCalledTimes(1);
    expect(playStreakChime).not.toHaveBeenCalled();
    expect(rings()).toBe(2);

    act(() => vi.advanceTimersByTime(700));
    act(() => vi.advanceTimersByTime(900));
    expect(playStreakChime).toHaveBeenCalledTimes(1);
    act(() => vi.advanceTimersByTime(1000));
    expect(rings()).toBe(0);
    expect(toast).toHaveBeenCalledTimes(1);
  });

  it("announces at once while the bar is hidden, and sears silently when it is back", () => {
    const { setHidden } = renderAndReachGoal(true);
    expect(toast).toHaveBeenCalledTimes(1);
    expect(playStreakChime).toHaveBeenCalledTimes(1);
    act(() => vi.advanceTimersByTime(10_000));
    expect(rings()).toBe(2);

    setHidden(false);
    act(() => vi.advanceTimersByTime(700));
    act(() => vi.advanceTimersByTime(2_000));
    expect(rings()).toBe(0);
    expect(toast).toHaveBeenCalledTimes(1);
    expect(playStreakChime).toHaveBeenCalledTimes(1);
  });

  it("catches up when the goal was reached out of its sight, once", () => {
    const { unmount } = renderAndReachGoal(false, { alreadyReached: true });
    expect(rings()).toBe(2);
    act(() => vi.advanceTimersByTime(700));
    act(() => vi.advanceTimersByTime(2_000));
    expect(rings()).toBe(0);
    expect(playStreakChime).toHaveBeenCalledTimes(1);
    expect(toast).toHaveBeenCalledTimes(1);
    act(() => vi.advanceTimersByTime(120_000));
    expect(toast).toHaveBeenCalledTimes(1);
    unmount();

    renderAndReachGoal(false, { alreadyReached: true });
    expect(rings()).toBe(0);
    act(() => vi.advanceTimersByTime(5_000));
    expect(toast).toHaveBeenCalledTimes(1);
  });

  it("does not repeat the toast when only the medal was missed", () => {
    renderAndReachGoal(true).unmount();
    expect(toast).toHaveBeenCalledTimes(1);

    renderAndReachGoal(false, { alreadyReached: true });
    expect(rings()).toBe(2);
    act(() => vi.advanceTimersByTime(700));
    act(() => vi.advanceTimersByTime(2_000));
    expect(rings()).toBe(0);
    expect(toast).toHaveBeenCalledTimes(1);
    expect(playStreakChime).toHaveBeenCalledTimes(1);
  });
});
