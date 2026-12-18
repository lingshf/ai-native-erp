// TBLINK-01 (D960) review 6215066249: the company a `?company=` names is never swapped for another —
// an existing company that is not a teaching sandbox opens no calculator, and a code on a company
// page not loaded yet is "not loaded yet" with a way to load the next page, not "does not exist".
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { json, serve } from "./companies-stub.ts";
import { companyZh } from "../src/ui/company-labels.ts";
import { masterZh } from "../src/ui/master-labels.ts";
import { expectRowExplainBlocked, sampleRow } from "./textbook-explain-support.ts";

const COMPANIES = "/api/v1/companies";
const open = (id: string) => `${companyZh["co.open"]} ${id}`;
const openLinks = () => screen.queryAllByRole("link", { name: /^打开 /u });
const describedBy = (control: HTMLElement) =>
  document.getElementById(control.getAttribute("aria-describedby") ?? "")?.textContent;
const companyReads = () =>
  vi
    .mocked(fetch)
    .mock.calls.filter(
      ([path, init]) => !init?.method && new URL(String(path), "http://x").pathname === COMPANIES,
    );

const cursors = () =>
  companyReads().map(([path]) => new URL(String(path), "http://x").searchParams.get("cursor"));

/**
 * companies-stub.ts after a generation: DEFAULT, TB01 on the first page; TB02, TB03 on the next,
 * whose first read answers 500 when `failNextOnce`.
 */
async function twoPages({ failNextOnce = false } = {}) {
  const fetcher = serve();
  const answer = fetcher.getMockImplementation() as typeof fetch;
  await fetch("/api/v1/demo/textbook", { method: "POST", body: "{}" });
  let failing = failNextOnce;
  fetcher.mockImplementation(async (path, init) => {
    const url = new URL(String(path), "http://localhost");
    if (url.pathname !== COMPANIES || init?.method) return answer(path, init);
    const { items } = await (await answer(path, init)).json();
    if (!url.searchParams.has("cursor"))
      return json({ items: items.slice(0, 2), nextCursor: items[1].code });
    if (failing) {
      failing = false;
      return json({}, 500);
    }
    return json({ items: items.slice(2), nextCursor: null });
  });
  fetcher.mockClear();
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
});

describe("the company a textbook link opens (TBLINK-01 review)", () => {
  it("opens no calculator for an existing company that is not a teaching sandbox", async () => {
    serve();
    await fetch("/api/v1/demo/textbook", { method: "POST", body: "{}" });
    window.history.replaceState(null, "", "/#/companies?company=DEFAULT");
    render(<App />);
    const ledger = await screen.findByRole("link", { name: open("FA-1") });
    expect(ledger.getAttribute("href")).toBe("#/journals?company=TB01");
    const calculator = screen.getByRole("button", { name: open("MA-1") }) as HTMLButtonElement;
    const sentence = companyZh["tb.notSample"].replace("{code}", "DEFAULT");
    expect([calculator.disabled, describedBy(calculator)]).toEqual([true, sentence]);
    expectRowExplainBlocked("MA-1", companyZh, sentence);
    expect(openLinks()).toEqual([ledger]);
    expect(screen.queryByRole("alert")).toBeNull();
    fireEvent.change(document.getElementById("workspace-company") as HTMLSelectElement, {
      target: { value: "TB02" },
    });
    const link = await screen.findByRole("link", { name: open("MA-1") });
    expect(link.getAttribute("href")).toBe("#/management/cvp?company=TB02&sample=MA-1");
  });

  it("closes a calculator's open ✦ panel once the selected company is not a sample (UI-18, D1277)", async () => {
    serve();
    await fetch("/api/v1/demo/textbook", { method: "POST", body: "{}" });
    window.history.replaceState(null, "", "/#/companies?company=TB02");
    render(<App />);
    await screen.findByRole("link", { name: open("MA-1") });
    const explain = `✦ ${companyZh["tb.explain"]}`;
    fireEvent.click(within(sampleRow("MA-1")).getByRole("button", { name: explain }));
    const panel = { name: interpretLabels.zh.title };
    expect(await screen.findByRole("complementary", panel)).toBeTruthy();
    fireEvent.change(document.getElementById("workspace-company") as HTMLSelectElement, {
      target: { value: "DEFAULT" },
    });
    const sentence = companyZh["tb.notSample"].replace("{code}", "DEFAULT");
    expect(await screen.findByText(sentence)).toBeTruthy();
    expect(screen.queryByRole("complementary", panel)).toBeNull();
    expectRowExplainBlocked("MA-1", companyZh, sentence);
  });

  it("says a ?company= on a page not loaded yet is not loaded yet, and links once its page loads", async () => {
    await twoPages();
    window.history.replaceState(null, "", "/#/companies?company=TB02");
    render(<App />);
    const sentence = companyZh["tb.unlistedCompany"].replace("{code}", "TB02");
    const notice = (await screen.findByText(sentence, { selector: "span" })).closest(
      "[role=status]",
    ) as HTMLElement;
    expect(notice).toBeTruthy();
    expect(screen.queryByText(companyZh["tb.missingCompany"].replace("{code}", "TB02"))).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(describedBy(screen.getByRole("button", { name: open("MA-1") }))).toBe(sentence);
    expectRowExplainBlocked("MA-1", companyZh, sentence);
    expect(openLinks()).toEqual([]);
    expect(companyReads()).toHaveLength(1);
    fireEvent.click(within(notice).getByRole("button", { name: masterZh["master.loadMore"] }));
    const link = await screen.findByRole("link", { name: open("MA-1") });
    expect(link.getAttribute("href")).toBe("#/management/cvp?company=TB02&sample=MA-1");
    expect(companyReads()).toHaveLength(2);
  });

  it("says a ?company= does not exist only once every page is loaded", async () => {
    await twoPages();
    window.history.replaceState(null, "", "/#/companies?company=ZZ");
    render(<App />);
    const sentence = companyZh["tb.unlistedCompany"].replace("{code}", "ZZ");
    const notice = (await screen.findByText(sentence, { selector: "span" })).closest(
      "[role=status]",
    ) as HTMLElement;
    expect(screen.queryByRole("alert")).toBeNull();
    fireEvent.click(within(notice).getByRole("button", { name: masterZh["master.loadMore"] }));
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain(companyZh["tb.missingCompany"].replace("{code}", "ZZ"));
    expect(within(alert).getByRole("button", { name: companyZh["tb.chooseCompany"] })).toBeTruthy();
    expect(openLinks()).toEqual([]);
    expect(companyReads()).toHaveLength(2);
  });

  it("retries a later company page that failed from its own cursor, then links", async () => {
    await twoPages({ failNextOnce: true });
    window.history.replaceState(null, "", "/#/companies?company=TB02");
    render(<App />);
    const sentence = companyZh["tb.unlistedCompany"].replace("{code}", "TB02");
    const notice = (await screen.findByText(sentence, { selector: "span" })).closest(
      "[role=status]",
    ) as HTMLElement;
    fireEvent.click(within(notice).getByRole("button", { name: masterZh["master.loadMore"] }));
    const alert = await screen.findByRole("alert");
    expect(openLinks()).toEqual([]);
    fireEvent.click(within(alert).getByRole("button", { name: masterZh["master.retry"] }));
    const link = await screen.findByRole("link", { name: open("MA-1") });
    expect(link.getAttribute("href")).toBe("#/management/cvp?company=TB02&sample=MA-1");
    expect(cursors()).toEqual([null, "TB01", "TB01"]);
  });
});
