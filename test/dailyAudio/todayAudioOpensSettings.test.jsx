import { describe, it, expect, vi } from "vitest";
import { screen, waitFor, fireEvent } from "@testing-library/react";
import { toast } from "react-toastify";

import { renderListenPage, todaysLesson } from "./renderListenPage";

/**
 * The Listen page with no lesson today and daily lessons off: its settings
 * card, and the dialogs its rows open.
 */
const openRow = async (name) => fireEvent.click((await screen.findByText(name)).closest("button"));

describe("The Listen page", () => {
  it("opens no dialog by itself", async () => {
    renderListenPage();
    await screen.findByText("Daily lessons are off");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("links to past lessons, as a page of its own, once there are some", async () => {
    renderListenPage({ pastLessons: 4 });
    const link = await screen.findByRole("link", { name: "Previous days" });
    expect(link.getAttribute("href")).toBe("/daily-audio/past-lessons");
  });

  it("has no past lessons link before there are any", async () => {
    renderListenPage();
    await screen.findByText("Daily lessons are off");
    expect(screen.queryByRole("link", { name: "Previous days" })).toBeNull();
  });

  it("links to the Daily lessons setting once daily lessons are set up", async () => {
    renderListenPage();
    const link = await screen.findByRole("link", { name: "Daily lessons" });
    expect(link.getAttribute("href")).toBe("/account_settings/daily_lessons");
  });

  it("has no Daily lessons link before they are set up: that page would send the learner back", async () => {
    renderListenPage({
      lesson: todaysLesson({ subscription_status: "not_subscribed" }),
    });
    await screen.findByText("Why we sleep");
    expect(screen.queryByRole("link", { name: "Daily lessons" })).toBeNull();
  });

  it("shows the lesson settings under the screen without a lesson", async () => {
    renderListenPage();
    expect((await screen.findByText("Type")).closest("button").textContent).toContain("Topic · football");
    expect(screen.queryByText("Schedule")).toBeNull();
  });

  it("keeps daily lessons off after a new topic is saved: off is sent once the topic is", async () => {
    const api = renderListenPage();
    await openRow("Type");
    await screen.findByRole("dialog", { name: "Lesson type" });
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "cooking" } });
    fireEvent.click(screen.getByText("Save settings"));
    expect(api.configureDailySubscription).toHaveBeenCalled();
    await waitFor(() =>
      expect(api.setDailySubscriptionEnabled).toHaveBeenCalledWith(
        "da",
        false,
        expect.any(Function),
        expect.any(Function),
      ),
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

  it("under a lesson with daily lessons off, the card is headed Lesson settings: no lesson comes next", async () => {
    renderListenPage({
      subscription: { lesson_type: "topic", raw_suggestion: "sleep", enabled: false },
      lesson: todaysLesson({ subscription_status: "off" }),
    });
    await screen.findByText("Why we sleep");
    expect(screen.getByRole("heading", { name: "Lesson settings" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Daily lesson settings" })).toBeNull();
  });

  it("under a lesson with daily lessons off, offers to turn them back on", async () => {
    const api = renderListenPage({
      subscription: { lesson_type: "topic", raw_suggestion: "sleep", enabled: false },
      lesson: todaysLesson({ subscription_status: "off" }),
    });
    fireEvent.click(await screen.findByText("Turn daily lessons back on"));
    expect(api.setDailySubscriptionEnabled).toHaveBeenCalledWith(
      "da",
      true,
      expect.any(Function),
      expect.any(Function),
    );
  });

  it("under a lesson made without daily lessons, sets them up with its type and subject", async () => {
    const api = renderListenPage({
      subscription: { lesson_type: null, enabled: false },
      lesson: todaysLesson({ canonical_suggestion: "importance of sleep", subscription_status: "not_subscribed" }),
    });
    fireEvent.click(await screen.findByText("Get a new lesson every day"));
    await waitFor(() =>
      expect(api.configureDailySubscription).toHaveBeenCalledWith(
        "da",
        "topic",
        "importance of sleep",
        expect.any(Function),
        expect.any(Function),
      ),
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
    const api = renderListenPage({ level: 0, preferences: { daily_goal_minutes: 10, audio_lesson_character: "man" } });
    fireEvent.click(await screen.findByText("Generate now"));
    await waitFor(() => expect(api.generateDailyLesson).toHaveBeenCalled());
    expect(screen.queryByRole("dialog", { name: "In the dialogues you speak as" })).toBeNull();
  });

  it("at A0, the old either counts as not chosen", async () => {
    const api = renderListenPage({
      level: 0,
      preferences: { daily_goal_minutes: 10, audio_lesson_character: "either" },
    });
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
});
