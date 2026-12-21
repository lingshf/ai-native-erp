// FAMA-13 (D904): the capital budgeting page (MA-6), calculated in the browser; only the AI
// interpretation calls the API, with the three inputs alone.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type CapitalBudgetField,
  type CapitalBudgetInputs,
  type CapitalBudgetIrrReason,
  capitalBudgetFieldIssues,
} from "@erp/core/contracts/capital-budgeting";
import { ma6CapitalBudgeting } from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import {
  capitalBudgetingEn,
  capitalBudgetingZh,
} from "../src/management/capital-budgeting-labels.ts";
import { ma6Inputs } from "../src/management/use-capital-budgeting.ts";
import { preferenceStorageKey } from "../src/ui/index.ts";
import { bodies, serve } from "./cvp-stub.ts";

const zh = capitalBudgetingZh;
const en = capitalBudgetingEn;
type Text = typeof zh | typeof en;
const at = (path: string) => window.history.replaceState(null, "", `/#/management/${path}`);
beforeEach(() => at("capital-budgeting?sample=MA-6"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const prefer = (language: "zh" | "en", teaching: boolean, theme: "red" | "green") =>
  window.localStorage.setItem(preferenceStorageKey, JSON.stringify({ language, theme, teaching }));
const yearlyTable = (t: Text) =>
  screen.findByRole("table", { name: t["capitalBudgeting.yearlyTable"] });
const rowText = (table: HTMLElement, name: string) =>
  within(table).getByRole("row", { name: new RegExp(`^${name}`, "u") }).textContent;
const measure = (name: string) =>
  screen.getByText(name, { selector: "dt" }).nextElementSibling?.textContent;
const input = (label: string) => screen.getByLabelText(label) as HTMLInputElement;
const yearInput = (t: Text, year: number) =>
  input(t["capitalBudgeting.cashFlowOf"].replace("{year}", String(year)));

describe("capital budgeting page (FAMA-13)", () => {
  it("keeps the page's MA-6 sample equal to the textbook's", () => {
    expect(ma6Inputs).toEqual(ma6CapitalBudgeting.inputs);
  });

  it("opens ?sample=MA-6 prefilled with the hand-calculated measures and years, reading nothing", async () => {
    const fetcher = serve();
    prefer("zh", true, "red");
    render(<App />);
    const group = await screen.findByRole("group", { name: "管理会计" });
    expect(within(group).getByRole("link", { name: "资本预算" }).getAttribute("href")).toBe(
      "#/management/capital-budgeting",
    );
    const table = await yearlyTable(zh);
    expect(rowText(table, "第 1 年")).toBe("第 1 年30,000.000.90909127,272.73−70,000.00−72,727.27");
    expect(rowText(table, "第 4 年")).toBe("第 4 年30,000.000.68301320,490.4020,000.00−4,904.04");
    expect(rowText(table, "第 5 年")).toBe("第 5 年40,000.000.62092124,836.8560,000.0019,932.82");
    expect(measure("净现值")).toBe("19,932.82");
    expect(measure("内含报酬率")).toBe("17.23%");
    expect(measure("现值指数")).toBe("1.1993");
    expect(measure("静态回收期")).toBe("3.33 年");
    expect(measure("折现回收期")).toBe("4.20 年");
    expect(measure("现值合计")).toBe("119,932.82");
    expect(screen.getByText(zh["capitalBudgeting.rounding"])).toBeTruthy();
    expect(screen.getByText(zh["capitalBudgeting.noJournal"])).toBeTruthy();
    expect(
      screen.getByRole("complementary", { name: zh["capitalBudgeting.teachingTitle"] }),
    ).toBeTruthy();
    // FLAKE-16: the sample is the first state; the address is cleaned by a later effect.
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/capital-budgeting"));
    const paths = fetcher.mock.calls.map(([url]) => new URL(String(url), "http://x").pathname);
    expect(paths.filter((path) => path.startsWith("/api/v1/ma"))).toEqual([]);
  });

  it("shows English in the green theme and lets AI interpret only the inputs", async () => {
    const fetcher = serve();
    prefer("en", false, "green");
    render(<App />);
    expect(rowText(await yearlyTable(en), "Year 5")).toBe(
      "Year 540,000.000.62092124,836.8560,000.0019,932.82",
    );
    expect(measure("Payback period")).toBe("3.33 years");
    expect(
      screen.queryByRole("complementary", { name: en["capitalBudgeting.teachingTitle"] }),
    ).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: `✦ ${en["capitalBudgeting.explain"]}` }));
    expect(await screen.findByText(interpretLabels.en.scopes.capitalBudget.summary)).toBeTruthy();
    fireEvent.click(
      await screen.findByRole("button", { name: `✦ ${interpretLabels.en.demoSend}` }),
    );
    expect(await screen.findByText("演示解读：MA-1")).toBeTruthy();
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ month: string }];
    expect(sent).toEqual({
      company: "DEFAULT",
      month: sent.month,
      scope: { kind: "capitalBudget", inputs: ma6CapitalBudgeting.inputs },
      teaching: false,
      language: "en",
    });
  });

  it("shows why the IRR does not apply, and a payback never reached, without a number", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await yearlyTable(zh);
    for (const year of [1, 2, 3, 4, 5])
      fireEvent.change(yearInput(zh, year), { target: { value: "0" } });
    expect(measure("内含报酬率")).toBe(zh["capitalBudgeting.irr.noSignChange"]);
    expect(measure("静态回收期")).toBe(zh["capitalBudgeting.notRecovered"]);
  });

  it("shows an IRR exactly on a half point rounded away from zero (review 6197743205)", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await yearlyTable(zh);
    fireEvent.change(input(zh["capitalBudgeting.initialInvestment"]), {
      target: { value: "100000" },
    });
    for (const year of [2, 3, 4, 5])
      fireEvent.change(yearInput(zh, year), { target: { value: "0" } });
    fireEvent.change(yearInput(zh, 1), { target: { value: "117225" } });
    expect(measure("内含报酬率")).toBe("17.23%");
    fireEvent.change(yearInput(zh, 1), { target: { value: "99995" } });
    expect(measure("内含报酬率")).toMatch(/^[−-]0\.01%$/u);
  });

  const investment = zh["capitalBudgeting.initialInvestment"];
  const rate = zh["capitalBudgeting.discountRate"];
  const year1 = zh["capitalBudgeting.cashFlowOf"].replace("{year}", "1");
  const boundaries: readonly [string, string, string, string][] = [
    [investment, "0.01", "0", zh["capitalBudgeting.issue.notPositive"]],
    [investment, "1", "-1", zh["capitalBudgeting.issue.investment"]],
    [investment, "1000000000000", "1000000000000.01", zh["capitalBudgeting.issue.tooLarge"]],
    [rate, "10.1234", "10.12345", zh["capitalBudgeting.issue.rate"]],
    [rate, "100", "101", zh["capitalBudgeting.issue.rateTooLarge"]],
    [year1, "-30000.25", "30000.255", zh["capitalBudgeting.issue.cashFlow"]],
    [year1, "-1000000000000", "-1000000000000.01", zh["capitalBudgeting.issue.tooLarge"]],
  ];
  it.each(boundaries)(
    "%s: %s is calculated, %s shows its issue and clears the results",
    async (label, valid, invalid, issue) => {
      serve();
      prefer("zh", false, "red");
      render(<App />);
      await yearlyTable(zh);
      fireEvent.change(input(label), { target: { value: valid } });
      expect(screen.getByRole("table", { name: zh["capitalBudgeting.yearlyTable"] })).toBeTruthy();
      expect(input(label).getAttribute("aria-invalid")).toBeNull();
      fireEvent.change(input(label), { target: { value: invalid } });
      expect(screen.queryByRole("table", { name: zh["capitalBudgeting.yearlyTable"] })).toBeNull();
      expect(
        screen.queryByRole("button", { name: `✦ ${zh["capitalBudgeting.explain"]}` }),
      ).toBeNull();
      expect(input(label).getAttribute("aria-invalid")).toBe("true");
      const describedBy = input(label).getAttribute("aria-describedby") ?? "";
      expect(document.getElementById(describedBy)?.textContent).toBe(issue);
      expect(screen.getByText(zh["capitalBudgeting.incomplete"])).toBeTruthy();
    },
  );

  it("adds years up to 30, never a 31st, and removes down to one", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await yearlyTable(zh);
    const add = screen.getByRole("button", { name: zh["capitalBudgeting.addYear"] });
    for (let year = 6; year <= 30; year += 1) {
      fireEvent.click(add);
      fireEvent.change(yearInput(zh, year), { target: { value: "1000" } });
    }
    expect(within(await yearlyTable(zh)).getAllByRole("row")).toHaveLength(1 + 30);
    expect((add as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(zh["capitalBudgeting.maxYears"])).toBeTruthy();
    fireEvent.click(add);
    expect(screen.queryByLabelText("第 31 年净现金流量")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "删除第 30 年" }));
    expect((add as HTMLButtonElement).disabled).toBe(false);
    for (let year = 29; year >= 2; year -= 1)
      fireEvent.click(screen.getByRole("button", { name: `删除第 ${year} 年` }));
    const last = screen.getByRole("button", { name: "删除第 1 年" }) as HTMLButtonElement;
    expect(last.disabled).toBe(true);
  });

  it("t1: the fields the core lets go negative get the full keyboard, also in an added year (D1303)", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await yearlyTable(zh);
    fireEvent.click(screen.getByRole("button", { name: zh["capitalBudgeting.addYear"] }));
    const years = ma6Inputs.cashFlows.length + 1;
    expect(years).toBeGreaterThanOrEqual(2);
    const takesMinusOne = (minusOne: Partial<CapitalBudgetInputs>) => {
      const [name] = Object.keys(minusOne) as CapitalBudgetField[];
      const issues = capitalBudgetFieldIssues({ ...ma6Inputs, ...minusOne });
      return !issues.some((issue) => issue.field === name);
    };
    const expectMode = (control: HTMLInputElement, minusOne: Partial<CapitalBudgetInputs>) =>
      expect(control.getAttribute("inputmode"), control.id).toBe(
        takesMinusOne(minusOne) ? "text" : "decimal",
      );
    expectMode(input(zh["capitalBudgeting.initialInvestment"]), { initialInvestment: "-1" });
    expectMode(input(zh["capitalBudgeting.discountRate"]), { discountRate: "-1" });
    for (let year = 1; year <= years; year += 1)
      expectMode(yearInput(zh, year), { cashFlows: ["-1"] });
  });

  it("starts empty without errors and fills MA-6 from the button; every control takes focus", async () => {
    at("capital-budgeting");
    serve();
    prefer("zh", false, "red");
    render(<App />);
    const sample = await screen.findByRole("button", { name: zh["capitalBudgeting.sample"] });
    expect(screen.queryByRole("table", { name: zh["capitalBudgeting.yearlyTable"] })).toBeNull();
    expect(document.querySelectorAll("[aria-invalid]")).toHaveLength(0);
    for (const control of [input(investment), input(rate), yearInput(zh, 1)]) {
      control.focus();
      expect(document.activeElement).toBe(control);
      expect(control.tabIndex).toBe(0);
    }
    sample.focus();
    fireEvent.click(document.activeElement as HTMLElement);
    expect(await yearlyTable(zh)).toBeTruthy();
    const explain = screen.getByRole("button", { name: `✦ ${zh["capitalBudgeting.explain"]}` });
    explain.focus();
    expect(document.activeElement).toBe(explain);
  });

  it("has a label for every measure, column and IRR reason in both languages", () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
    const reasons: CapitalBudgetIrrReason[] = ["noSignChange", "multipleSignChanges", "outOfRange"];
    const keys = [
      ...["payback", "discountedPayback", "npv", "profitabilityIndex", "irr", "presentValueTotal"],
      ...["cashFlow", "discountFactor", "presentValue", "cumulativeCashFlow"],
      "cumulativePresentValue",
      ...reasons.map((reason) => `irr.${reason}`),
    ].map((key) => `capitalBudgeting.${key}`);
    for (const labels of [zh, en] as Record<string, string>[])
      for (const key of keys) expect(labels[key], key).toBeTruthy();
    for (const language of ["zh", "en"] as const)
      expect(interpretLabels[language].scopes.capitalBudget.detail).toBeTruthy();
  });
});
