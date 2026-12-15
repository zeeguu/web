import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import LessonSettings from "../../src/dailyAudio/LessonSettings";

const api = { getAudioLessonSettings: () => {} };
const row = (name) => screen.getByText(name).closest("button");

describe("LessonSettings", () => {
  it("names the type and what it is about in one row", () => {
    render(<LessonSettings type="topic" subject="importance of sleep" api={api} onChangeType={vi.fn()} />);
    expect(row("Type").textContent).toContain("Topic · importance of sleep");
  });

  it("is about the next lesson, and has no Schedule row: that is in Settings", () => {
    render(<LessonSettings type="topic" subject="sleep" api={api} onChangeType={vi.fn()} />);
    expect(screen.getByRole("heading", { name: "Daily lesson settings" })).toBeTruthy();
    expect(screen.queryByText("Schedule")).toBeNull();
  });

  it("leaves the Pace row out when the pace could not be loaded", () => {
    const failing = { getAudioLessonSettings: (ok, fail) => fail() };
    render(<LessonSettings type="topic" subject="sleep" api={failing} onChangeType={vi.fn()} />);
    expect(screen.queryByText("Pace")).toBeNull();
  });

});
