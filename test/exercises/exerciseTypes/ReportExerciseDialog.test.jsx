import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import ReportExerciseDialog from "../../../src/exercises/exerciseTypes/ReportExerciseDialog";

describe("ReportExerciseDialog's Copy link", () => {
  it("is not there without a link", () => {
    render(<ReportExerciseDialog open onClose={() => {}} />);
    expect(screen.queryByText("Copy link")).toBeNull();
  });

  it("copies the link it was given", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal("navigator", { ...window.navigator, clipboard: { writeText } });
    render(<ReportExerciseDialog open onClose={() => {}} exerciseUrl="https://example.org/exercise/Match/1,2" />);
    fireEvent.click(screen.getByText("Copy link"));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("https://example.org/exercise/Match/1,2"));
    vi.unstubAllGlobals();
  });
});
