import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { APIContext } from "../../src/contexts/APIContext";
import LocalStorage from "../../src/assorted/LocalStorage";
import ShareText from "../../src/texts/ShareText";

describe("ShareText", () => {
  beforeEach(() => LocalStorage.setLanguageNames({ ro: "Romanian" }));
  afterEach(() => delete navigator.share);

  function setup(getShortTextLink) {
    render(
      <APIContext.Provider value={{ getShortTextLink }}>
        <ShareText textId={7} language="ro" />
      </APIContext.Provider>,
    );
  }

  it("makes no link until asked, then shares it", async () => {
    navigator.share = vi.fn(() => Promise.resolve());
    const getLink = vi.fn(() => Promise.resolve("k3Xq9pLm2a"));
    setup(getLink);
    expect(getLink).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Share this text" }));
    expect(getLink).toHaveBeenCalledWith(7);
    await userEvent.click(await screen.findByRole("button", { name: "Share link" }));

    expect(navigator.share).toHaveBeenCalledTimes(1);
    const shared = navigator.share.mock.calls[0][0];
    expect(shared.url).toMatch(/\/text\/k3Xq9pLm2a$/);
    expect(shared.title).toBe("A text in Romanian");
  });

  it("says so when there is no link to share", async () => {
    setup(() => Promise.reject(new Error("offline")));
    await userEvent.click(screen.getByRole("button", { name: "Share this text" }));
    expect(await screen.findByText(/Could not make a link/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Share link" })).toBeNull();
  });
});
