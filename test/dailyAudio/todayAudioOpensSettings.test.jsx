import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { toast } from "react-toastify";
import { MemoryRouter } from "react-router-dom";

import { APIContext } from "../../src/contexts/APIContext";
import { UserContext } from "../../src/contexts/UserContext";
import TodayAudio from "../../src/dailyAudio/TodayAudio";

/**
 * The Listen page with no lesson today and daily lessons off: its settings
 * card, and the dialogs its rows open.
 */
function renderListenPage({ configureFails = false, lesson = null, subscription, level = 3, preferences = {}, pastLessons = 0 } = {}) {
  const api = {
    configureDailySubscription: vi.fn((lang, type, suggestion, ok, fail) => (configureFails ? fail(new Error("500")) : ok?.())),
    setDailySubscriptionEnabled: vi.fn((lang, enabled, ok) => ok?.()),
    getDailySubscription: vi.fn((lang, ok) =>
      ok(subscription === undefined ? { lesson_type: "topic", raw_suggestion: "football", enabled: false } : subscription),
    ),
    getTodaysLesson: vi.fn((lang, ok) => ok(lesson || { subscription_status: "off" })),
    getAudioLessonSettings: vi.fn(),
    getAudioLessonSituations: vi.fn((lang, ok) => ok([])),
    getLessonDialogues: vi.fn(),
    logUserActivity: vi.fn(),
    updateLessonState: vi.fn(),
    getAudioLessonGenerationProgress: vi.fn((ok) => ok(null)),
    getUserPreferences: vi.fn(() => Promise.resolve(preferences)),
    saveUserPreferences: vi.fn((prefs, ok) => ok?.("OK")),
    generateDailyLesson: vi.fn(),
    checkDailyLessonFeasibility: vi.fn((ok) => ok({ feasible: true })),
    getPastDailyLessons: vi.fn((limit, offset, ok) => ok({ lessons: [], pagination: { total: pastLessons } })),
  };
  render(
    <MemoryRouter initialEntries={["/daily-audio"]}>
      <APIContext.Provider value={api}>
        <UserContext.Provider
          value={{ userDetails: { learned_language: "da", da_cefr_level: level }, setUserDetails: vi.fn() }}
        >
          <TodayAudio />
        </UserContext.Provider>
      </APIContext.Provider>
    </MemoryRouter>,
  );
  return api;
}

const openRow = async (name) => fireEvent.click((await screen.findByText(name)).closest("button"));

describe("The Listen page", () => {
  it("opens no dialog by itself", async () => {
    renderListenPage();
    await screen.findByText("Daily lessons are off");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("links to past lessons, as a page of its own, once there are some", async () => {
    renderListenPage({ pastLessons: 4 });
    const link = await screen.findByRole("link", { name: "Past Lessons" });
    expect(link.getAttribute("href")).toBe("/daily-audio/past-lessons");
  });

  it("has no past lessons link before there are any", async () => {
    renderListenPage();
    await screen.findByText("Daily lessons are off");
    expect(screen.queryByRole("link", { name: "Past Lessons" })).toBeNull();
  });

  it("shows the lesson settings under the screen without a lesson", async () => {
    renderListenPage();
    expect((await screen.findByText("Type")).closest("button").textContent).toContain("Topic · football");
    expect(screen.getByText("Schedule").closest("button").textContent).toContain("Off");
  });

  it("keeps daily lessons off after a new topic is saved: off is sent once the topic is", async () => {
    const api = renderListenPage();
    await openRow("Type");
    await screen.findByRole("dialog", { name: "Lesson type" });
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "cooking" } });
    fireEvent.click(screen.getByText("Save settings"));
    expect(api.configureDailySubscription).toHaveBeenCalled();
    await waitFor(() =>
      expect(api.setDailySubscriptionEnabled).toHaveBeenCalledWith("da", false, expect.any(Function), expect.any(Function)),
    );
  });

  it("says so when the topic could not be saved", async () => {
    const error = vi.spyOn(toast, "error").mockImplementation(() => {});
    const api = renderListenPage({ configureFails: true });
    await openRow("Type");
    await screen.findByRole("dialog", { name: "Lesson type" });
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "cooking" } });
    fireEvent.click(screen.getByText("Save settings"));
    await waitFor(() => expect(error).toHaveBeenCalled());
    expect(api.setDailySubscriptionEnabled).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it("turns daily lessons on from the Schedule row", async () => {
    const api = renderListenPage();
    await openRow("Schedule");
    await screen.findByRole("dialog", { name: "Schedule" });
    fireEvent.click(screen.getByRole("radio", { name: "Every day" }));
    await waitFor(() =>
      expect(api.setDailySubscriptionEnabled).toHaveBeenCalledWith("da", true, expect.any(Function), expect.any(Function)),
    );
  });

  it("under a lesson made without daily lessons, Every day sets them up with its type and subject", async () => {
    // The lesson's player keeps its place in localStorage
    const store = {};
    vi.stubGlobal("localStorage", {
      getItem: (k) => store[k] ?? null,
      setItem: (k, v) => (store[k] = String(v)),
      removeItem: (k) => delete store[k],
    });
    const api = renderListenPage({
      subscription: { lesson_type: null, enabled: false },
      lesson: {
        lesson_id: 7,
        title: "Why we sleep",
        lesson_type: "topic",
        canonical_suggestion: "importance of sleep",
        audio_url: "",
        words: [],
        subscription_status: "not_subscribed",
      },
    });
    expect((await screen.findByText("Schedule")).closest("button").textContent).toContain("Off");
    await openRow("Schedule");
    await screen.findByRole("dialog", { name: "Schedule" });
    fireEvent.click(screen.getByRole("radio", { name: "Every day" }));
    await waitFor(() =>
      expect(api.configureDailySubscription).toHaveBeenCalledWith(
        "da",
        "topic",
        "importance of sleep",
        expect.any(Function),
        expect.any(Function),
      ),
    );
    await waitFor(() =>
      expect(api.setDailySubscriptionEnabled).toHaveBeenCalledWith("da", true, expect.any(Function), expect.any(Function)),
    );
  });

  it("under a lesson without its subscription status, Off turns daily lessons off for real", async () => {
    const store = {};
    vi.stubGlobal("localStorage", {
      getItem: (k) => store[k] ?? null,
      setItem: (k, v) => (store[k] = String(v)),
      removeItem: (k) => delete store[k],
    });
    const api = renderListenPage({
      subscription: { lesson_type: "topic", enabled: true },
      lesson: { lesson_id: 7, title: "Why we sleep", lesson_type: "topic", canonical_suggestion: "sleep", audio_url: "", words: [] },
    });
    expect((await screen.findByText("Schedule")).closest("button").textContent).toContain("Every day");
    await openRow("Schedule");
    await screen.findByRole("dialog", { name: "Schedule" });
    fireEvent.click(screen.getByRole("radio", { name: "Off" }));
    await waitFor(() =>
      expect(api.setDailySubscriptionEnabled).toHaveBeenCalledWith("da", false, expect.any(Function), expect.any(Function)),
    );
  });

  it("at A0, asks who the learner speaks as before Generate now makes a lesson, if they never said", async () => {
    const api = renderListenPage({ level: 0 });
    fireEvent.click(await screen.findByText("Generate now"));
    await screen.findByRole("dialog", { name: "In the dialogues you speak as" });
    expect(api.generateDailyLesson).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("radio", { name: "A woman" }));
    expect(api.saveUserPreferences.mock.calls[0][0]).toEqual({ audio_lesson_character: "woman" });
    await waitFor(() => expect(api.generateDailyLesson).toHaveBeenCalled());
    expect(screen.queryByRole("dialog", { name: "In the dialogues you speak as" })).toBeNull();
  });

  it("at A0 with the role chosen, Generate now makes the lesson without asking", async () => {
    const api = renderListenPage({ level: 0, preferences: { audio_lesson_character: "man" } });
    fireEvent.click(await screen.findByText("Generate now"));
    await waitFor(() => expect(api.generateDailyLesson).toHaveBeenCalled());
    expect(screen.queryByRole("dialog", { name: "In the dialogues you speak as" })).toBeNull();
  });

  it("at A0, the old either counts as not chosen", async () => {
    const api = renderListenPage({ level: 0, preferences: { audio_lesson_character: "either" } });
    fireEvent.click(await screen.findByText("Generate now"));
    await screen.findByRole("dialog", { name: "In the dialogues you speak as" });
    expect(api.generateDailyLesson).not.toHaveBeenCalled();
  });

  it("above A0, Generate now never asks for the role", async () => {
    const api = renderListenPage();
    fireEvent.click(await screen.findByText("Generate now"));
    expect(api.generateDailyLesson).toHaveBeenCalled();
    expect(api.getUserPreferences).not.toHaveBeenCalled();
  });
  afterEach(() => vi.unstubAllGlobals());
});
