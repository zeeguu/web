import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";

import StreakMedal from "../../src/components/StreakMedal";

describe("StreakMedal", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  function renderSearing() {
    const events = [];
    render(
      <StreakMedal
        percent={96}
        searing
        onLanded={() => events.push("landed")}
        onSeared={() => events.push("seared")}
      />,
    );
    return events;
  }

  it("shows the ring only while there is a goal left to reach", () => {
    const { rerender } = render(<StreakMedal percent={40} />);
    expect(screen.queryAllByRole("progressbar")).toHaveLength(2);
    rerender(<StreakMedal percent={100} done />);
    expect(screen.queryAllByRole("progressbar")).toHaveLength(0);
  });

  it("lands, then reports that the searing is over, once each", () => {
    const events = renderSearing();
    vi.advanceTimersByTime(700);
    expect(events).toEqual([]);
    vi.advanceTimersByTime(100);
    expect(events).toEqual(["landed"]);
    vi.advanceTimersByTime(5000);
    expect(events).toEqual(["landed", "seared"]);
  });

  it("goes straight to the medal with reduced motion", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const events = renderSearing();
    expect(screen.queryAllByRole("progressbar")).toHaveLength(0);
    vi.advanceTimersByTime(1);
    expect(events).toEqual(["landed", "seared"]);
  });
});
