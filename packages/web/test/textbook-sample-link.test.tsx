// TBLINK-01 (D960): the companies page's "Open" of a textbook sample before its company is known.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { serve } from "./companies-stub.ts";
import { companyZh } from "../src/ui/company-labels.ts";

/** Holds the company list and catalogue reads (not the generation) until `release`. */
function gated() {
  const fetcher = serve();
  const answer = fetcher.getMockImplementation() as typeof fetch;
  const held: (() => void)[] = [];
  let holding = false;
  fetcher.mockImplementation(async (path, init) => {
    const { pathname } = new URL(String(path), "http://localhost");
    const read = pathname === "/api/v1/companies" || pathname === "/api/v1/demo/textbook";
    if (holding && read && init?.method !== "POST")
      await new Promise<void>((resolve) => held.push(resolve));
    return answer(path, init);
  });
  return {
    hold: () => {
      holding = true;
    },
    release: () => {
      holding = false;
      for (const resolve of held.splice(0)) resolve();
    },
  };
}

beforeEach(() => window.history.replaceState(null, "", "/#/companies"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("textbook sample links (TBLINK-01)", () => {
  it("reproduces the defect: before its company loads, Open FA-1 lands without company=", async () => {
    const server = gated();
    render(<App />);
    const open = await screen.findByRole("link", { name: `${companyZh["co.open"]} FA-1` });
    server.hold();
    fireEvent.click(screen.getByRole("button", { name: companyZh["tb.generate"] }));
    fireEvent.click(open);
    expect(window.location.hash).toBe("#/journals");
    server.release();
  });
});
