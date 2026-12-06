import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import LessonSettings from "../../src/dailyAudio/LessonSettings";

const api = { getAudioLessonSettings: () => {} };
const row = (name) => screen.getByText(name).closest("button");

describe("LessonSettings", () => {
  it("names the type and what it is about in one row", () => {
    render(<LessonSettings type="topic" subject="importance of sleep" api={api} onChangeType={vi.fn()} schedule={null} />);
    expect(row("Type").textContent).toContain("Topic · importance of sleep");
  });

  it("with daily lessons set up, says how often they come", () => {
    render(<LessonSettings type="topic" subject="sleep" api={api} onChangeType={vi.fn()} schedule={{ on: false, onChange: vi.fn() }} />);
    expect(row("Schedule").textContent).toContain("Off");
  });

  it("leaves the Pace row out when the pace could not be loaded", () => {
    const failing = { getAudioLessonSettings: (ok, fail) => fail() };
    render(<LessonSettings type="topic" subject="sleep" api={failing} onChangeType={vi.fn()} schedule={null} />);
    expect(screen.queryByText("Pace")).toBeNull();
  });

});
