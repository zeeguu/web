import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";

import redirect from "../../src/utils/routing/routing";
import useRedirectLink from "../../src/hooks/useRedirectLink";

vi.mock("../../src/utils/routing/routing", () => ({ default: vi.fn() }));

describe("where logging in leads", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });
  afterEach(() => window.history.replaceState(null, "", "/"));

  it("is the shared text whose Log in was tapped, though the app started on that text", () => {
    window.history.replaceState(null, "", "/text/k3Xq9pLm2a");
    const { result } = renderHook(() => useRedirectLink()); // App, mounted once

    const text = "https://zeeguu.org/text/k3Xq9pLm2a";
    window.history.pushState(null, "", `/log_in?redirectLink=${encodeURIComponent(text)}`);
    result.current.handleRedirectLinkOrGoTo("/articles");

    expect(redirect).toHaveBeenCalledWith(text);
  });

  it("is the given page without a link", () => {
    const { result } = renderHook(() => useRedirectLink());
    result.current.handleRedirectLinkOrGoTo("/articles");
    expect(redirect).toHaveBeenCalledWith("/articles");
  });
});
