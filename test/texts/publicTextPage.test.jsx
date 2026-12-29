import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import { APIContext } from "../../src/contexts/APIContext";
import { SystemLanguagesContext } from "../../src/contexts/SystemLanguagesContext";
import PublicSharedArticlePage from "../../src/reader/publicArticle/PublicSharedArticlePage";
import { consumePendingSharedArticle } from "../../src/reader/publicArticle/publicReaderLogic";

const TEXT = { language: "ro", part: "text", tokenized_paragraphs: [] };

function open(getPublicShortText) {
  return render(
    <APIContext.Provider value={{ funnelEvent: vi.fn(), getPublicShortText }}>
      <SystemLanguagesContext.Provider value={{}}>
        <MemoryRouter>
          <PublicSharedArticlePage link="k3Xq9pLm2a" view="text" />
        </MemoryRouter>
      </SystemLanguagesContext.Provider>
    </APIContext.Provider>,
  );
}

describe("a shared text without an account", () => {
  beforeEach(() => localStorage.clear());

  it("is brought back after sign-up, whatever was appended to its link", async () => {
    window.history.replaceState(null, "", "/text/k3Xq9pLm2a?source=deeplink");
    open((code, onSuccess) => onSuccess(TEXT));
    await userEvent.click(screen.getByRole("button", { name: "Create account" }));
    expect(consumePendingSharedArticle(localStorage)).toBe("/text/k3Xq9pLm2a");
  });

  it("is kept out of search engines, and only it", () => {
    const { unmount } = open((code, onSuccess) => onSuccess(TEXT));
    expect(document.querySelector('meta[name="robots"]').content).toBe("noindex");
    unmount();
    expect(document.querySelector('meta[name="robots"]')).toBeNull();
  });

  it("says the text is gone only when it is", () => {
    const { unmount } = open((code, _, onError) => onError({ status: 404 }));
    expect(screen.getByText(/no longer shared/)).toBeInTheDocument();
    unmount();
    open((code, _, onError) => onError({ status: 429 }));
    expect(screen.getByText(/Please try again/)).toBeInTheDocument();
  });
});
