// FAMA-03 (D857): the cost-volume-profit page over a stubbed API; every request is recorded.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AccountDto } from "@erp/core/contracts";
import { ma1Cvp } from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { ma1Inputs } from "../src/management/cvp-inputs.tsx";
import { cvpEn, cvpZh } from "../src/management/cvp-labels.ts";
import { preferenceStorageKey } from "../src/ui/preferences.ts";
import { company, product, response, stockProduct } from "./trade-orders-fixtures.ts";

const expense: AccountDto = {
  code: "6601",
  name: "Wages",
  category: "EXPENSE",
  reportGroup: "otherExpense",
  normalSide: "DEBIT",
  purpose: "general",
  controlModule: null,
  contraOf: null,
  manualAllowed: true,
  active: true,
  revision: 1,
  builtin: false,
};
const cash: AccountDto = { ...expense, code: "1002", name: "Cash", category: "ASSET" };
const period = (month: string) => ({ month, status: "open", revision: 1, modules: [] });
const noBreakEven = {
  status: "invalid",
  issues: [{ path: ["unitVariableCost"], code: "contribution_not_positive" }],
};
const actuals = {
  status: "result",
  currency: "CNY",
  volume: "800",
  revenue: "48000.00",
  cost: "28800.00",
  price: "60",
  unitVariableCost: "36",
  fixedCost: "12000.00",
};

/** Each option list as pages; like the API, a cursor is the key of its page's last item. */
type Pages = Record<
  "/api/v1/periods" | "/api/v1/trade/tradeProduct" | "/api/v1/accounts",
  unknown[][]
>;
const onePage: Pages = {
  "/api/v1/periods": [[period("2026-01"), period("2026-02")]],
  "/api/v1/trade/tradeProduct": [[stockProduct]],
  "/api/v1/accounts": [[cash, expense]],
};

function serve(calculated: unknown = { status: "result", ...ma1Cvp.expected }, pages = onePage) {
  const fetcher = vi.fn<typeof fetch>(async (path) => {
    const url = new URL(String(path), "http://localhost");
    if (url.pathname === "/api/v1/companies")
      return response({ items: [company], nextCursor: null });
    const list = pages[url.pathname as keyof Pages];
    if (list) {
      const keyOf = (page: unknown[] | undefined) => {
        const last = page?.at(-1) as { month?: string; code?: string } | undefined;
        return last?.month ?? last?.code ?? null;
      };
      const cursor = url.searchParams.get("cursor");
      const index = cursor ? list.findIndex((page) => keyOf(page) === cursor) + 1 : 0;
      const nextCursor = index + 1 < list.length ? keyOf(list[index]) : null;
      return response({ items: list[index], nextCursor });
    }
    if (url.pathname === "/api/v1/ma/cvp") return response(calculated);
    if (url.pathname === "/api/v1/ma/cvp/actuals") return response(actuals);
    if (url.pathname === "/api/v1/ai/status")
      return response({ provider: "demo", modes: ["draft", "explain", "intent", "interpret"] });
    if (url.pathname === "/api/v1/ai/interpret")
      return response({ status: "answer", text: "演示解读：MA-1" });
    return response({}, 404);
  });
  vi.stubGlobal("fetch", fetcher);
  return fetcher;
}
const bodies = (fetcher: ReturnType<typeof serve>, path: string) =>
  fetcher.mock.calls
    .filter(([url, init]) => String(url) === path && init?.method === "POST")
    .map(([, init]) => JSON.parse(String(init?.body)));
const prefer = (language: "zh" | "en", teaching: boolean) =>
  window.localStorage.setItem(
    preferenceStorageKey,
    JSON.stringify({ language, theme: "red", teaching }),
  );

beforeEach(() => window.history.replaceState(null, "", "/#/management/cvp"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("cost-volume-profit page (FAMA-03)", () => {
  it("keeps the page's MA-1 sample equal to the textbook's", () => {
    expect(ma1Inputs).toEqual(ma1Cvp.inputs);
  });

  it("loads MA-1 from the reports menu and shows the textbook numbers", async () => {
    const fetcher = serve();
    prefer("zh", true);
    render(<App />);
    const group = await screen.findByRole("group", { name: "只读报表" });
    expect(within(group).getByRole("link", { name: "本量利分析" }).getAttribute("href")).toBe(
      "#/management/cvp",
    );
    expect(await screen.findByRole("complementary", { name: cvpZh["cvp.teachingTitle"] }));
    fireEvent.click(await screen.findByRole("button", { name: cvpZh["cvp.sample"] }));
    const table = await screen.findByRole("table", { name: cvpZh["cvp.result"] });
    const row = (name: string) => within(table).getByRole("row", { name: new RegExp(name, "u") });
    expect(row(cvpZh["cvp.breakEvenVolume"]).textContent).toContain("500.00");
    expect(row(cvpZh["cvp.breakEvenSales"]).textContent).toContain("30,000.00");
    expect(row(cvpZh["cvp.targetVolume"]).textContent).toContain("750.00");
    expect(row(cvpZh["cvp.marginRatio"]).textContent).toContain("37.50");
    expect(row(cvpZh["cvp.operatingLeverage"]).textContent).toContain("2.67");
    const sensitivity = screen.getByRole("table", { name: cvpZh["cvp.sensitivity"] });
    expect(within(sensitivity).getByRole("row", { name: /单价/u }).textContent).toBe(
      "单价12,000.006.67",
    );
    expect(within(sensitivity).getByRole("row", { name: /单位变动成本/u }).textContent).toBe(
      "单位变动成本4,320.00−4.00",
    );
    expect(bodies(fetcher, "/api/v1/ma/cvp")).toEqual([ma1Cvp.inputs]);
  });

  it("fills the inputs from the month's actuals, read only", async () => {
    const fetcher = serve();
    render(<App />);
    fireEvent.click(await screen.findByRole("checkbox", { name: "6601 · Wages" }));
    expect(screen.queryByRole("checkbox", { name: /1002/u })).toBeNull();
    expect((screen.getByLabelText(cvpZh["cvp.month"]) as HTMLSelectElement).value).toBe("2026-02");
    fireEvent.change(screen.getByLabelText(cvpZh["cvp.month"]), { target: { value: "2026-01" } });
    fireEvent.change(screen.getByLabelText(cvpZh["cvp.price"]), { target: { value: "1" } });
    fireEvent.change(screen.getByLabelText(cvpZh["cvp.actualVolume"]), { target: { value: "1" } });
    fireEvent.click(screen.getByRole("button", { name: cvpZh["cvp.fetch"] }));
    expect(await screen.findByText(/已按 BOLT 2026-01 的实际数填入：销量 800/u)).toBeTruthy();
    expect(bodies(fetcher, "/api/v1/ma/cvp/actuals")).toEqual([
      { company: "DEFAULT", month: "2026-01", product: "BOLT", expenseAccounts: ["6601"] },
    ]);
    expect(bodies(fetcher, "/api/v1/ma/cvp")).toEqual([{ ...ma1Inputs, fixedCost: "12000.00" }]);
    expect((screen.getByLabelText(cvpZh["cvp.price"]) as HTMLInputElement).value).toBe("60");
    expect(fetcher.mock.calls.filter(([, init]) => init?.method === "POST")).toHaveLength(2);
  });

  it("drops a month's actuals once the month, product or accounts change", async () => {
    const fetcher = serve();
    render(<App />);
    await screen.findByRole("checkbox", { name: "6601 · Wages" });
    const month = screen.getByLabelText(cvpZh["cvp.month"]);
    fireEvent.change(month, { target: { value: "2026-01" } });
    fireEvent.click(await screen.findByRole("button", { name: cvpZh["cvp.fetch"] }));
    const filled = /已按 BOLT 2026-01 的实际数填入/u;
    expect(await screen.findByText(filled)).toBeTruthy();
    fireEvent.change(month, { target: { value: "2026-02" } });
    expect(screen.queryByText(/的实际数填入/u)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: cvpZh["cvp.fetch"] }));
    expect(await screen.findByText(/已按 BOLT 2026-02 的实际数填入/u)).toBeTruthy();
    fireEvent.click(screen.getByRole("checkbox", { name: "6601 · Wages" }));
    expect(screen.queryByText(/的实际数填入/u)).toBeNull();
    expect(bodies(fetcher, "/api/v1/ma/cvp/actuals").map((body) => body.month)).toEqual([
      "2026-01",
      "2026-02",
    ]);
  });

  it("reads every period page and loads more products and accounts on request", async () => {
    const fetcher = serve(undefined, {
      "/api/v1/periods": [[period("2026-01")], [period("2026-02"), period("2026-03")]],
      "/api/v1/trade/tradeProduct": [[product], [stockProduct]],
      "/api/v1/accounts": [[cash], [expense]],
    });
    prefer("en", false);
    render(<App />);
    const month = (await screen.findByLabelText(cvpEn["cvp.month"])) as HTMLSelectElement;
    await vi.waitFor(() => expect(month.value).toBe("2026-03"));
    expect([...month.options].map((option) => option.value)).toEqual([
      "2026-03",
      "2026-02",
      "2026-01",
    ]);
    expect(screen.queryByRole("option", { name: /BOLT/u })).toBeNull();
    expect(screen.queryByRole("checkbox", { name: "6601 · Wages" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: cvpEn["cvp.moreProducts"] }));
    fireEvent.click(screen.getByRole("button", { name: cvpEn["cvp.moreAccounts"] }));
    expect(await screen.findByRole("option", { name: "BOLT · Fictional Bolt" })).toBeTruthy();
    expect(await screen.findByRole("checkbox", { name: "6601 · Wages" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: cvpEn["cvp.moreProducts"] })).toBeNull();
    expect(screen.queryByRole("button", { name: cvpEn["cvp.moreAccounts"] })).toBeNull();
    const cursors = fetcher.mock.calls
      .map(([url]) => String(url))
      .filter((url) => url.includes("cursor="));
    expect(cursors).toHaveLength(3);
  });

  it("tells a zero unit contribution from a negative one, in both languages", async () => {
    serve(noBreakEven);
    render(<App />);
    fireEvent.change(await screen.findByLabelText(cvpZh["cvp.price"]), {
      target: { value: "36.00" },
    });
    fireEvent.click(screen.getByRole("button", { name: cvpZh["cvp.calculate"] }));
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain(cvpZh["cvp.issue.contribution_zero"]);
    expect(alert.textContent).not.toContain("亏钱");
    expect(cvpEn["cvp.issue.contribution_zero"]).not.toMatch(/loses money/u);
    expect(cvpEn["cvp.issue.contribution_negative"]).toMatch(/loses money/u);
  });

  it("explains a price below variable cost and lets AI interpret only the five inputs", async () => {
    const fetcher = serve(noBreakEven);
    prefer("en", false);
    render(<App />);
    const field = (name: string) => screen.findByLabelText(name);
    fireEvent.change(await field(cvpEn["cvp.price"]), { target: { value: "30" } });
    fireEvent.click(screen.getByRole("button", { name: cvpEn["cvp.calculate"] }));
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain(cvpEn["cvp.noBreakEven"]);
    expect(alert.textContent).toContain(cvpEn["cvp.issue.contribution_negative"]);
    expect(screen.queryByRole("complementary", { name: cvpEn["cvp.teachingTitle"] })).toBeNull();
    expect(screen.queryByRole("table")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: `✦ ${cvpEn["cvp.explain"]}` }));
    expect(await screen.findByText(interpretLabels.en.scopes.cvp.summary)).toBeTruthy();
    fireEvent.click(
      await screen.findByRole("button", { name: `✦ ${interpretLabels.en.demoSend}` }),
    );
    expect(await screen.findByText("演示解读：MA-1")).toBeTruthy();
    expect(bodies(fetcher, "/api/v1/ai/interpret")).toEqual([
      {
        company: "DEFAULT",
        month: "2026-02",
        scope: { kind: "cvp", inputs: { ...ma1Inputs, price: "30" } },
        teaching: false,
        language: "en",
      },
    ]);
  });
});
