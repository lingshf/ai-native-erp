// FAMA-03 (D857): the cost-volume-profit page over a stubbed API; every request is recorded.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ma1Cvp } from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { ma1Inputs } from "../src/management/cvp-inputs.tsx";
import { cvpEn, cvpZh } from "../src/management/cvp-labels.ts";
import { bodies, cash, expense, noBreakEven, period, prefer, serve } from "./cvp-stub.ts";
import { product, stockProduct } from "./trade-orders-fixtures.ts";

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

  it("names a failed next page, keeps what loaded usable and retries that page", async () => {
    serve(
      undefined,
      {
        "/api/v1/periods": [[period("2026-01")], [period("2026-02")]],
        "/api/v1/trade/tradeProduct": [[stockProduct], [{ ...stockProduct, code: "NUT" }]],
        "/api/v1/accounts": [[expense]],
      },
      new Set(["/api/v1/periods@2026-01", "/api/v1/trade/tradeProduct@BOLT"]),
    );
    prefer("en", false);
    render(<App />);
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain(cvpEn["cvp.listFailed"]);
    const month = screen.getByLabelText(cvpEn["cvp.month"]) as HTMLSelectElement;
    expect(month.value).toBe("2026-01");
    expect(screen.getByRole("button", { name: cvpEn["cvp.fetch"] })).toHaveProperty(
      "disabled",
      false,
    );
    fireEvent.click(within(alert).getByRole("button", { name: "Retry" }));
    await vi.waitFor(() => expect(month.value).toBe("2026-02"));
    expect(screen.queryByRole("alert")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: cvpEn["cvp.moreProducts"] }));
    const failed = await screen.findByRole("alert");
    fireEvent.click(within(failed).getByRole("button", { name: "Retry" }));
    expect(await screen.findByRole("option", { name: /^NUT/u })).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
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
  it("names an unlisted ?company= instead of opening another company (FAMA-02c, D858)", async () => {
    window.history.replaceState(null, "", "/#/management/cvp?company=NOPE");
    const fetcher = serve();
    prefer("zh", true);
    render(<App />);
    expect((await screen.findByRole("alert")).textContent).toContain("找不到公司 NOPE");
    expect(screen.queryByRole("button", { name: cvpZh["cvp.sample"] })).toBeNull();
    const paths = fetcher.mock.calls.map(
      ([url]) => new URL(String(url), "http://localhost").pathname,
    );
    expect(
      paths.filter(
        (path) => path.startsWith("/api/v1/companies/") || path.startsWith("/api/v1/ma"),
      ),
    ).toEqual([]);
  });
});
