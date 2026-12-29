import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route } from "react-router-dom";

import { APIContext } from "../../src/contexts/APIContext";
import { UserContext } from "../../src/contexts/UserContext";
import TextLinkRouteEntry from "../../src/texts/TextLinkRouteEntry";

vi.mock("../../src/reader/publicArticle/PublicSharedArticlePage", () => ({
  default: ({ link, view }) => <div>{`public ${view} ${link}`}</div>,
}));

function open(session, addShortTextFromLink) {
  render(
    <APIContext.Provider value={{ addShortTextFromLink }}>
      <UserContext.Provider value={{ session }}>
        <MemoryRouter initialEntries={["/text/k3Xq9pLm2a"]}>
          <Route path="/text/:code" component={TextLinkRouteEntry} />
          <Route path="/texts/read" render={({ location }) => <div>{`reader ${location.search}`}</div>} />
        </MemoryRouter>
      </UserContext.Provider>
    </APIContext.Provider>,
  );
}

describe("/text/<code>", () => {
  it("is the public page without an account, and keeps nothing", () => {
    const add = vi.fn();
    open(null, add);
    expect(screen.getByText("public text k3Xq9pLm2a")).toBeInTheDocument();
    expect(add).not.toHaveBeenCalled();
  });

  it("opens the text reader with an account", async () => {
    open("session", () => Promise.resolve(12));
    expect(await screen.findByText("reader ?id=12")).toBeInTheDocument();
  });

  it("says so when the text is no longer shared", async () => {
    open("session", () => Promise.reject(new Error("HTTP 404")));
    expect(await screen.findByText(/no longer shared/)).toBeInTheDocument();
  });
});
