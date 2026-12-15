import { describe, it, expect, afterEach } from "vitest";
import { screen, fireEvent, waitFor, within } from "@testing-library/react";
import { toast } from "react-toastify";

import { renderListenPage, todaysLesson } from "./renderListenPage";

/**
 * After the learner changes a setting of their daily lesson, the Listen page
 * says when the change applies, and offers to make today's lesson again while
 * the day's regeneration is left (the API's can_regenerate). How the toast
 * looks, with and without the offer, is in its stories; here only what the
 * stories cannot show: what Regenerate asks for, and silence when nothing
 * changed.
 */

// Daily lessons about "sleep", turned on
const subscription = { lesson_type: "topic", raw_suggestion: "sleep", enabled: true };

// Change the pace in its dialog, then close it
async function changePace() {
  fireEvent.click((await screen.findByText("Pace")).closest("button"));
  const dialog = await screen.findByRole("dialog", { name: "Pace" });
  fireEvent.click(within(dialog).getByRole("radio", { name: "6–12" }));
  fireEvent.click(within(dialog).getByText("Close"));
}

afterEach(() => toast.dismiss());

describe("After a settings change, the Listen page", () => {
  it("regenerates today's lesson with the subject the daily lessons have now", async () => {
    const api = renderListenPage({ subscription, lesson: todaysLesson({ can_regenerate: true }) });
    await changePace();
    await screen.findByText("Changes apply from tomorrow's lesson");
    fireEvent.click(screen.getByRole("button", { name: "Regenerate today's" }));
    await waitFor(() => expect(api.generateDailyLesson).toHaveBeenCalled());
    // With the subject the daily lessons have now
    expect(api.generateDailyLesson.mock.calls[0].slice(2)).toEqual(["sleep", "topic"]);
  });

  it("says nothing before anything changed", async () => {
    renderListenPage({ subscription, lesson: todaysLesson({ can_regenerate: true }) });
    fireEvent.click((await screen.findByText("Pace")).closest("button"));
    fireEvent.click(within(await screen.findByRole("dialog", { name: "Pace" })).getByText("Close"));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Pace" })).toBeNull());
    expect(screen.queryByText("Changes apply from tomorrow's lesson")).toBeNull();
  });
});
