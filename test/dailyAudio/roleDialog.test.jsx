import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import RoleDialog from "../../src/dailyAudio/RoleDialog";

describe("RoleDialog", () => {
  it("offers only A man and A woman", () => {
    render(<RoleDialog api={{ saveUserPreferences: vi.fn() }} onChosen={vi.fn()} onDismiss={vi.fn()} />);
    expect(screen.getAllByRole("radio").map((r) => r.textContent)).toEqual(["A man", "A woman"]);
  });

  it("says so when the role could not be saved, and makes no lesson", () => {
    const onChosen = vi.fn();
    const api = { saveUserPreferences: vi.fn((prefs, ok, fail) => fail("HTTP 500")) };
    render(<RoleDialog api={api} onChosen={onChosen} onDismiss={vi.fn()} />);
    fireEvent.click(screen.getByRole("radio", { name: "A man" }));
    expect(onChosen).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toContain("Could not save");
    expect(screen.getByRole("radio", { name: "A man" }).getAttribute("aria-checked")).toBe("false");
  });
});
