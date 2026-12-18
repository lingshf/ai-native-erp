// TBLINK-01 (D960): a textbook sample's "Open" on the companies page links only once its company is
// known; while a list loads it is a disabled button, and an unknown `?company=` or a failed read is
// a recoverable alert. The server is companies-stub.ts with reads held or failed on demand.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { conflict, json, serve } from "./companies-stub.ts";
import { companyEn, companyZh } from "../src/ui/company-labels.ts";
import { masterZh } from "../src/ui/master-labels.ts";
import { preferenceStorageKey } from "../src/ui/preferences.ts";
import { expectRowExplainBlocked } from "./textbook-explain-support.ts";

const COMPANIES = "/api/v1/companies";
const CATALOGUE = "/api/v1/demo/textbook";
type Read = typeof COMPANIES | typeof CATALOGUE;
type Failure = "500" | "abort";

const failures: Record<Failure, () => Promise<Response>> = {
  "500": async () => json({ ...conflict, code: "UNAVAILABLE" }, 500),
  abort: () => Promise.reject(new DOMException("The operation was aborted.", "AbortError")),
};

/** companies-stub.ts whose company list and catalogue reads can be held or failed. */
function server() {
  const fetcher = serve();
  const answer = fetcher.getMockImplementation() as typeof fetch;
  const held: (() => void)[] = [];
  const holding = new Set<string>();
  const failing = new Map<string, Failure>();
  fetcher.mockImplementation(async (path, init) => {
    const { pathname } = new URL(String(path), "http://localhost");
    const failure = init?.method === "POST" ? undefined : failing.get(pathname);
    if (failure) return failures[failure]();
    if (init?.method !== "POST" && holding.has(pathname))
      await new Promise<void>((resolve) => held.push(resolve));
    return answer(path, init);
  });
  return {
    /** Creates TB01–TB03 before the page reads anything. */
    generate: () => fetch(CATALOGUE, { method: "POST", body: "{}" }),
    hold: (...reads: Read[]) => {
      for (const read of reads) holding.add(read);
    },
    fail: (read: Read, failure: Failure) => failing.set(read, failure),
    release: () => {
      holding.clear();
      failing.clear();
      for (const resolve of held.splice(0)) resolve();
    },
  };
}

const open = (id: string) => `${companyZh["co.open"]} ${id}`;
const openLinks = () => screen.queryAllByRole("link", { name: /^打开 /u });
const href = (link: HTMLElement) => link.getAttribute("href");
const describedBy = (control: HTMLElement) =>
  document.getElementById(control.getAttribute("aria-describedby") ?? "")?.textContent;

/** Clicks, then presses Enter on, a disabled "Open"; neither leaves the companies page. */
function tryOpen(id: string) {
  const button = screen.getByRole("button", { name: open(id) }) as HTMLButtonElement;
  expect(button.disabled).toBe(true);
  fireEvent.click(button);
  button.focus();
  expect(document.activeElement).not.toBe(button);
  fireEvent.keyDown(button, { key: "Enter" });
  expect(window.location.hash).toMatch(/^#\/companies/u);
  return button;
}

beforeEach(() => window.history.replaceState(null, "", "/#/companies"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("textbook sample links (TBLINK-01)", () => {
  it("keeps Open a disabled button until its company is known; after loading it links with company=", async () => {
    const stub = server();
    render(<App />);
    const noHost = await screen.findByRole("button", { name: open("FA-1") });
    expect(describedBy(noHost)).toBe(companyZh["tb.noHost"]);
    expectRowExplainBlocked("FA-1", companyZh, companyZh["tb.noHost"]);
    stub.hold(COMPANIES, CATALOGUE);
    fireEvent.click(screen.getByRole("button", { name: companyZh["tb.generate"] }));
    expect((await screen.findByRole("status")).textContent).toContain(
      companyZh["tb.loadingCompany"],
    );
    expect(openLinks()).toEqual([]);
    for (const id of ["FA-1", "MA-1"]) {
      expect(describedBy(tryOpen(id))).toBe(companyZh["tb.loadingCompany"]);
      expectRowExplainBlocked(id, companyZh, companyZh["tb.loadingCompany"]);
    }
    stub.release();
    const link = await screen.findByRole("link", { name: open("FA-1") });
    expect(href(link)).toBe("#/journals?company=TB01");
    fireEvent.click(link);
    expect(window.location.hash).toBe("#/journals?company=TB01");
  });

  it("links a calculator only to the ?company= in the address, and nothing while the list loads", async () => {
    const stub = server();
    render(<App />);
    await screen.findByRole("button", { name: open("MA-1") });
    stub.hold(COMPANIES);
    fireEvent.click(screen.getByRole("button", { name: companyZh["tb.generate"] }));
    // The catalogue is back with TB01 hosting FA-1; the company list without TB01 is still loading.
    fireEvent.click(await screen.findByRole("link", { name: "TB01" }));
    expect(window.location.hash).toBe("#/companies?company=TB01");
    expect(await screen.findByText(companyZh["tb.loadingCompany"])).toBeTruthy();
    expect(openLinks()).toEqual([]);
    const codes = screen
      .getAllByRole("link")
      .map((link) => href(link)?.match(/company=(\w+)/u)?.[1]);
    expect(codes.filter((code) => code && code !== "TB01")).toEqual([]);
    tryOpen("MA-1");
    stub.release();
    const calculator = await screen.findByRole("link", { name: open("MA-1") });
    expect(href(calculator)).toBe("#/management/cvp?company=TB01&sample=MA-1");
  });

  it.each([
    ["zh", "red", companyZh],
    ["en", "green", companyEn],
  ] as const)(
    "names an unknown ?company= (%s, %s) and focuses the company select",
    async (language, theme, t) => {
      window.localStorage.setItem(
        preferenceStorageKey,
        JSON.stringify({ language, theme, teaching: false }),
      );
      await server().generate();
      window.history.replaceState(null, "", "/#/companies?company=ZZ");
      render(<App />);
      const alert = await screen.findByRole("alert");
      const sentence = t["tb.missingCompany"].replace("{code}", "ZZ");
      expect(alert.textContent).toContain(sentence);
      expect(screen.queryByText(t["tb.loadingCompany"])).toBeNull();
      const name = `${t["co.open"]} FA-1`;
      const button = (await screen.findByRole("button", { name })) as HTMLButtonElement;
      expect([button.disabled, describedBy(button)]).toEqual([true, sentence]);
      expectRowExplainBlocked("FA-1", t, sentence);
      expect(screen.queryAllByRole("link", { name: new RegExp(`^${t["co.open"]} `, "u") })).toEqual(
        [],
      );
      expect(document.body.textContent).not.toMatch(/\b(?:tb|co|master)\.[a-z]/u);
      expect(document.querySelector(".workspace")?.getAttribute("data-theme")).toBe(theme);
      fireEvent.click(within(alert).getByRole("button", { name: t["tb.chooseCompany"] }));
      const select = document.activeElement as HTMLSelectElement;
      expect(select.id).toBe("workspace-company");
      fireEvent.change(select, { target: { value: "TB02" } });
      const calculator = await screen.findByRole("link", { name: `${t["co.open"]} MA-1` });
      expect(href(calculator)).toBe("#/management/cvp?company=TB02&sample=MA-1");
    },
  );

  it.each(["500", "abort"] as const)(
    "retries a company list that failed (%s), then links",
    async (failure) => {
      const stub = server();
      await stub.generate();
      stub.fail(COMPANIES, failure);
      render(<App />);
      const alert = await screen.findByRole("alert");
      expect(alert.textContent).toContain(masterZh["master.error"]);
      expect(screen.queryByRole("table", { name: companyZh["tb.list"] })).toBeNull();
      expect(openLinks()).toEqual([]);
      stub.release();
      fireEvent.click(within(alert).getByRole("button", { name: masterZh["master.retry"] }));
      const link = await screen.findByRole("link", { name: open("FA-1") });
      expect(href(link)).toBe("#/journals?company=TB01");
    },
  );

  it.each(["500", "abort"] as const)(
    "retries only a catalogue read that failed (%s), then links",
    async (failure) => {
      const stub = server();
      render(<App />);
      await screen.findByRole("button", { name: open("FA-1") });
      stub.fail(CATALOGUE, failure);
      fireEvent.click(screen.getByRole("button", { name: companyZh["tb.generate"] }));
      const alert = await screen.findByText(masterZh["master.error"], { exact: false });
      expect(alert.closest("[role=alert]")).toBeTruthy();
      expect(openLinks()).toEqual([]);
      expect(describedBy(tryOpen("FA-1"))).toBe(masterZh["master.error"]);
      expectRowExplainBlocked("FA-1", companyZh, masterZh["master.error"]);
      expect(document.body.textContent).not.toMatch(/\b(?:tb|co|master)\.[a-z]/u);
      stub.release();
      const reads = vi.mocked(fetch).mock.calls.length;
      fireEvent.click(screen.getByRole("button", { name: masterZh["master.retry"] }));
      const link = await screen.findByRole("link", { name: open("FA-1") });
      expect(href(link)).toBe("#/journals?company=TB01");
      const retried = vi
        .mocked(fetch)
        .mock.calls.slice(reads)
        .map(([path]) => String(path));
      expect(retried).toEqual([CATALOGUE]);
    },
  );
});
