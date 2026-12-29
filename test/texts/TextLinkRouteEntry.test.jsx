import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route } from "react-router-dom";

import { APIContext } from "../../src/contexts/APIContext";
import { UserContext } from "../../src/contexts/UserContext";
import TextLinkRouteEntry from "../../src/texts/TextLinkRouteEntry";

vi.mock("../../src/reader/publicArticle/PublicSharedArticlePage", () => ({
  default: ({ link, view }) => <div>{`public ${view} ${link}`}</div>,
}));

vi.mock("../../src/AppLayout", () => ({ default: ({ children }) => <div>{children}</div> }));

const httpError = (status) => Object.assign(new Error(`HTTP ${status}`), { status });

function open(session, addShortTextFromLink, userDetails) {
  render(
    <APIContext.Provider value={{ addShortTextFromLink }}>
      <UserContext.Provider value={{ session, userDetails }}>
        <MemoryRouter initialEntries={["/text/k3Xq9pLm2a"]}>
          <Route path="/text/:code" component={TextLinkRouteEntry} />
          <Route path="/verify_email" render={() => <div>verify page</div>} />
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
    open("session", () => Promise.reject(httpError(404)));
    expect(await screen.findByText(/no longer shared/)).toBeInTheDocument();
  });

  it("does not blame the link when the server is the problem", async () => {
    open("session", () => Promise.reject(httpError(500)));
    expect(await screen.findByText(/Please try again/)).toBeInTheDocument();
    expect(screen.queryByText(/no longer shared/)).toBeNull();
  });

  it("asks an unconfirmed account to confirm its email first", () => {
    const add = vi.fn();
    open("session", add, { requires_email_verification: true });
    expect(screen.getByText("verify page")).toBeInTheDocument();
    expect(add).not.toHaveBeenCalled();
  });
});
