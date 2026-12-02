// AI-05 (D839): the home page's "needs attention" card over a stubbed API; every request is recorded.
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { InsightsDto } from "@erp/core/contracts/insights";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { insightsText } from "../src/home-insights/insights-labels.ts";
import { label } from "../src/ui/index.ts";
import { bodies, prefer } from "./cvp-stub.ts";
import { company, response } from "./trade-orders-fixtures.ts";

const zh = insightsText("zh");
const second = { ...company, code: "SECOND", name: "Second" };
const health = { service: "ai-native-erp", contractVersion: "1", profile: "local" };
const withItems: InsightsDto = {
  company: "DEFAULT",
  month: "2026-01",
  items: [
    {
      id: "overdueReceivables:CNY",
      category: "overdueReceivables",
      count: 1,
      amount: "120.00",
      currency: "CNY",
      href: "/trade-reports?company=DEFAULT&side=AR",
      top: [
        {
          documentId: "doc-1",
          number: "SI-0001",
          party: "C1 · Customer",
          dueDate: "2026-01-10",
          amount: "120.00",
          href: "/trade/invoices/doc-1?company=DEFAULT",
        },
      ],
    },
    {
      id: "journalDrafts",
      category: "journalDrafts",
      count: 2,
      href: "/journals?company=DEFAULT&month=2026-01&status=draft",
    },
  ],
};

function serve(data: "configured" | "unconfigured", insights: (code: string) => Response) {
  const fetcher = vi.fn<typeof fetch>(async (path) => {
    const url = new URL(String(path), "http://localhost");
    if (url.pathname === "/api/v1/health") return response({ ...health, data });
    if (url.pathname === "/api/v1/companies")
      return response({ items: [company, second], nextCursor: null });
    if (url.pathname === "/api/v1/insights") return insights(url.searchParams.get("company")!);
    if (url.pathname === "/api/v1/ai/status")
      return response({ provider: "demo", modes: ["draft", "explain", "intent", "interpret"] });
    if (url.pathname === "/api/v1/ai/interpret")
      return response({ status: "answer", text: "演示解读：草稿" });
    return response({}, 404);
  });
  vi.stubGlobal("fetch", fetcher);
  return fetcher;
}
const paths = (fetcher: ReturnType<typeof serve>) =>
  fetcher.mock.calls.map(([path]) => String(path));
const card = async () =>
  within((await screen.findByRole("heading", { name: /需要关注/u })).closest("section")!);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("home needs-attention card (AI-05)", () => {
  it("lists each item with its deep link, figures and top rows", async () => {
    serve("configured", () => response(withItems));
    render(<App />);
    const list = await card();
    const overdue = await list.findByRole("link", { name: zh.categories.overdueReceivables });
    expect(list.getByText("2026-01")).toBeTruthy();
    expect(overdue.getAttribute("href")).toBe("#/trade-reports?company=DEFAULT&side=AR");
    expect(list.getByText("1 项 · 120.00 CNY")).toBeTruthy();
    expect(list.getByRole("link", { name: "SI-0001" }).getAttribute("href")).toBe(
      "#/trade/invoices/doc-1?company=DEFAULT",
    );
    expect(list.getByText(/C1 · Customer · 到期 2026-01-10 · 120.00/u)).toBeTruthy();
    expect(list.getByRole("link", { name: zh.categories.journalDrafts }).getAttribute("href")).toBe(
      "#/journals?company=DEFAULT&month=2026-01&status=draft",
    );
    expect(list.getByText("2 项")).toBeTruthy();
    expect(list.getAllByRole("button", { name: `✦ ${zh.ask}` })).toHaveLength(2);
  });

  it("says nothing needs attention when the list is empty", async () => {
    serve("configured", () => response({ company: "DEFAULT", month: "2026-01", items: [] }));
    render(<App />);
    expect(await (await card()).findByText(zh.empty)).toBeTruthy();
  });

  it("reads no company or insight before the ledger is configured", async () => {
    const fetcher = serve("unconfigured", () => response({}, 500));
    render(<App />);
    expect(await screen.findByText(label("zh", "shell.unconfigured"))).toBeTruthy();
    expect(screen.queryByRole("heading", { name: /需要关注/u })).toBeNull();
    expect(paths(fetcher)).toEqual(["/api/v1/health"]);
  });

  it("shows an error with Retry, and Retry reads the list again", async () => {
    let fail = true;
    serve("configured", () => {
      const result = fail ? response({}, 500) : response(withItems);
      fail = false;
      return result;
    });
    render(<App />);
    const list = await card();
    const alert = await list.findByRole("alert");
    expect(alert.textContent).toContain(zh.error);
    fireEvent.click(within(alert).getByRole("button", { name: zh.retry }));
    expect(await list.findByRole("link", { name: zh.categories.journalDrafts })).toBeTruthy();
    expect(list.queryByRole("alert")).toBeNull();
  });

  it("reads the company named in the address", async () => {
    const fetcher = serve("configured", (code) =>
      response({ company: code, month: "2026-01", items: [] }),
    );
    window.history.replaceState(null, "", "/#/?company=SECOND");
    render(<App />);
    expect(await (await card()).findByText(zh.empty)).toBeTruthy();
    expect(paths(fetcher).filter((path) => path.startsWith("/api/v1/insights"))).toEqual([
      "/api/v1/insights?company=SECOND",
    ]);
  });

  it("reads the list again when Home is entered again for the same company", async () => {
    let calls = 0;
    const fetcher = serve("configured", () => {
      calls += 1;
      return response(
        calls === 1 ? { company: "DEFAULT", month: "2026-01", items: [] } : withItems,
      );
    });
    render(<App />);
    expect(await (await card()).findByText(zh.empty)).toBeTruthy();
    act(() => {
      window.location.hash = "#/journals?company=DEFAULT";
    });
    await waitFor(() => expect(screen.queryByRole("heading", { name: /需要关注/u })).toBeNull());
    act(() => {
      window.location.hash = "#/?company=DEFAULT";
    });
    const list = await card();
    expect(await list.findByRole("link", { name: zh.categories.journalDrafts })).toBeTruthy();
    expect(list.queryByText(zh.empty)).toBeNull();
    expect(paths(fetcher).filter((path) => path.startsWith("/api/v1/insights"))).toEqual([
      "/api/v1/insights?company=DEFAULT",
      "/api/v1/insights?company=DEFAULT",
    ]);
  });

  it("asks AI with the item's category and figures only", async () => {
    const fetcher = serve("configured", () => response(withItems));
    prefer("en", true);
    render(<App />);
    const heading = await screen.findByRole("heading", { name: /Needs attention/u });
    const list = within(heading.closest("section")!);
    const asks = await list.findAllByRole("button", { name: `✦ ${insightsText("en").ask}` });
    fireEvent.click(asks[0]!);
    expect(await screen.findByText(interpretLabels.en.scopes.insight.summary)).toBeTruthy();
    fireEvent.click(
      await screen.findByRole("button", { name: `✦ ${interpretLabels.en.demoSend}` }),
    );
    expect(await screen.findByText("演示解读：草稿")).toBeTruthy();
    expect(bodies(fetcher as never, "/api/v1/ai/interpret")).toEqual([
      {
        company: "DEFAULT",
        month: "2026-01",
        scope: { kind: "insight", category: "overdueReceivables", currency: "CNY" },
        teaching: true,
        language: "en",
      },
    ]);
  });
});
