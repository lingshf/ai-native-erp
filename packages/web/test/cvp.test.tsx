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
import { company, response, stockProduct } from "./trade-orders-fixtures.ts";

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

function serve(calculated: unknown = { status: "result", ...ma1Cvp.expected }) {
  const fetcher = vi.fn<typeof fetch>(async (path) => {
    const url = new URL(String(path), "http://localhost");
    if (url.pathname === "/api/v1/companies")
      return response({ items: [company], nextCursor: null });
    if (url.pathname === "/api/v1/periods")
      return response({ items: [period("2026-01"), period("2026-02")], nextCursor: null });
    if (url.pathname === "/api/v1/trade/tradeProduct")
      return response({ items: [stockProduct], nextCursor: null });
    if (url.pathname === "/api/v1/accounts")
      return response({ items: [cash, expense], nextCursor: null });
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

  it("loads MA-1 from the management accounting menu and shows the textbook numbers", async () => {
    const fetcher = serve();
    prefer("zh", true);
    render(<App />);
    const group = await screen.findByRole("group", { name: "管理会计" });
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

  it("explains a price below variable cost and lets AI interpret only the five inputs", async () => {
    const fetcher = serve(noBreakEven);
    prefer("en", false);
    render(<App />);
    const field = (name: string) => screen.findByLabelText(name);
    fireEvent.change(await field(cvpEn["cvp.price"]), { target: { value: "30" } });
    fireEvent.click(screen.getByRole("button", { name: cvpEn["cvp.calculate"] }));
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain(cvpEn["cvp.noBreakEven"]);
    expect(alert.textContent).toContain(cvpEn["cvp.issue.contribution_not_positive"]);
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
