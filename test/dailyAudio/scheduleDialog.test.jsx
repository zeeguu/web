import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ScheduleDialog } from "../../src/dailyAudio/ScheduleDialog";

const checked = (name) => screen.getByRole("radio", { name }).getAttribute("aria-checked");

describe("ScheduleDialog", () => {
  it("saves a pick and stays open, the note saying what it means", () => {
    const onChange = vi.fn((enabled, done) => done(true));
    const onDismiss = vi.fn();
    render(<ScheduleDialog on={false} onChange={onChange} onDismiss={onDismiss} />);
    fireEvent.click(screen.getByRole("radio", { name: "Every day" }));
    expect(onChange).toHaveBeenCalledWith(true, expect.any(Function));
    expect(onDismiss).not.toHaveBeenCalled();
    expect(checked("Every day")).toBe("true");
    expect(screen.getByText(/ready for you every day/)).toBeTruthy();
  });

  it("puts the choice back when it could not be saved", () => {
    render(<ScheduleDialog on={false} onChange={(enabled, done) => done(false)} onDismiss={vi.fn()} />);
    fireEvent.click(screen.getByRole("radio", { name: "Every day" }));
    expect(checked("Off")).toBe("true");
  });

  it("closes with Close", () => {
    const onDismiss = vi.fn();
    render(<ScheduleDialog on onChange={vi.fn()} onDismiss={onDismiss} />);
    fireEvent.click(screen.getByText("Close"));
    expect(onDismiss).toHaveBeenCalled();
  });
});
