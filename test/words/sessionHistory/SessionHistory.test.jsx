import { describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import SessionHistory from "../../../src/words/SessionHistory";
import { APIContext } from "../../../src/contexts/APIContext";

const audio = (title, start) => ({
  session_type: "audio",
  lesson_title: title,
  completed: true,
  start_time: start,
  duration: 120000,
  words: [],
  word_count: 0,
});
const morning = audio("Morning lesson", "2027-01-01T10:00:00Z");
const noon = audio("Noon lesson", "2027-01-01T11:00:00Z");

function renderHistory() {
  const requests = [];
  const api = {
    getSessionHistoryByRange: vi.fn((from, to, onData, onError) => requests.push({ onData, onError })),
  };
  render(
    <MemoryRouter>
      <APIContext.Provider value={api}>
        <SessionHistory />
      </APIContext.Provider>
    </MemoryRouter>,
  );
  return requests;
}

const comeBack = () => act(() => void document.dispatchEvent(new Event("visibilitychange")));
const titles = () => screen.queryAllByText(/lesson$/).map((e) => e.textContent);

describe("My Activity", () => {
  it("shows the newest session of a day first", () => {
    const requests = renderHistory();
    act(() => requests[0].onData([noon, morning])); // the API sends newest first
    expect(titles()).toEqual(["Noon lesson", "Morning lesson"]);
  });

  it("reloads on coming back to the page, keeping the list on screen meanwhile", () => {
    const requests = renderHistory();
    act(() => requests[0].onData([morning]));
    comeBack();
    expect(requests).toHaveLength(2);
    expect(titles()).toEqual(["Morning lesson"]);
    act(() => requests[1].onData([noon, morning]));
    expect(titles()).toEqual(["Noon lesson", "Morning lesson"]);
  });

  it("keeps the list when that reload fails", () => {
    const requests = renderHistory();
    act(() => requests[0].onData([morning]));
    comeBack();
    act(() => requests[1].onError());
    expect(titles()).toEqual(["Morning lesson"]);
  });

  it("does not start a second request while the first is loading", () => {
    const requests = renderHistory();
    comeBack();
    expect(requests).toHaveLength(1);
  });
});
