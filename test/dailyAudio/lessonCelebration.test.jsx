import React from "react";
import { describe, expect, it } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ToastContainer } from "react-toastify";
import useLessonCelebration from "../../src/dailyAudio/useLessonCelebration";
import { lessonCompletedMessage } from "../../src/dailyAudio/audioUtils";

function Lesson() {
  const { confettiSource, celebrate, endCelebration } = useLessonCelebration();
  return (
    <>
      <button onClick={() => celebrate(5)}>finish lesson</button>
      <button onClick={endCelebration}>confetti fallen</button>
      {confettiSource && <div>confetti</div>}
    </>
  );
}

// The app's default closes toasts after 2 s; here after 50 ms.
function renderLesson() {
  const view = (withLesson) => (
    <>
      <ToastContainer autoClose={50} />
      {withLesson && <Lesson />}
    </>
  );
  const { rerender } = render(view(true));
  return { leavePage: () => rerender(view(false)) };
}

const MESSAGE = "🎉 Lesson completed, 5th time!";

// jsdom runs no CSS animations, so the toast's exit has to be ended by hand.
async function toastGone() {
  await waitFor(() => {
    const toastBox = screen.queryByText(MESSAGE)?.closest(".Toastify__toast");
    if (toastBox) fireEvent.animationEnd(toastBox);
    expect(screen.queryByText(MESSAGE)).toBeNull();
  });
}

describe("lesson celebration", () => {
  it("keeps the toast up until the confetti has fallen", async () => {
    renderLesson();
    fireEvent.click(screen.getByText("finish lesson"));
    const toastText = await screen.findByText(MESSAGE);
    expect(screen.getByText("confetti")).toBeTruthy();
    // No timer of its own: that is what the progress bar's animation drives.
    expect(toastText.closest(".Toastify__toast").querySelector(".Toastify__progress-bar--animated")).toBeNull();
    await act(() => new Promise((resolve) => setTimeout(resolve, 200)));
    expect(screen.getByText(MESSAGE)).toBeTruthy();

    fireEvent.click(screen.getByText("confetti fallen"));
    await toastGone();
  });

  it("ends the confetti when the toast is dismissed", async () => {
    renderLesson();
    fireEvent.click(screen.getByText("finish lesson"));
    fireEvent.click(await screen.findByText(MESSAGE));
    await toastGone();
    await waitFor(() => expect(screen.queryByText("confetti")).toBeNull());
  });

  it("takes the toast away when the learner leaves the page", async () => {
    const { leavePage } = renderLesson();
    fireEvent.click(screen.getByText("finish lesson"));
    await screen.findByText(MESSAGE);
    leavePage();
    await toastGone();
  });
});

describe("lessonCompletedMessage", () => {
  it.each([
    [undefined, "🎉 Lesson completed!"],
    [1, "🎉 Lesson completed!"],
    [2, "🎉 Lesson completed, 2nd time!"],
    [3, "🎉 Lesson completed, 3rd time!"],
    [11, "🎉 Lesson completed, 11th time!"],
    [21, "🎉 Lesson completed, 21st time!"],
  ])("%s listens: %s", (count, message) => {
    expect(lessonCompletedMessage(count)).toBe(message);
  });
});
