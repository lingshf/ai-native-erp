// FAMA-12 (D903): the flexible budget page (MA-5), calculated in the browser; only the AI
// interpretation calls the API, with the fourteen inputs alone.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type FlexibleBudgetInputKey,
  flexibleBudgetInputKeys,
  flexibleBudgetRowKeys,
  overheadVarianceKinds,
} from "@erp/core/contracts/flexible-budget";
import { ma5FlexibleBudget } from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { flexibleBudgetEn, flexibleBudgetZh } from "../src/management/flexible-budget-labels.ts";
import { ma5Inputs } from "../src/management/use-flexible-budget.ts";
import { bodies, prefer, serve } from "./cvp-stub.ts";

const zh = flexibleBudgetZh;
const en = flexibleBudgetEn;
beforeEach(() =>
  window.history.replaceState(null, "", "/#/management/flexible-budget?sample=MA-5"),
);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const budgetTable = (t: typeof zh | typeof en) =>
  screen.findByRole("table", { name: t["flexibleBudget.budgetTable"] });
const rowText = (table: HTMLElement, name: string) =>
  within(table).getByRole("row", { name: new RegExp(`^${name}`, "u") }).textContent;
const field = (t: typeof zh | typeof en, key: FlexibleBudgetInputKey) =>
  screen.getByLabelText(t[`flexibleBudget.${key}`]) as HTMLInputElement;

describe("flexible budget page (FAMA-12)", () => {
  it("keeps the page's MA-5 sample equal to the textbook's", () => {
    expect(ma5Inputs).toEqual(ma5FlexibleBudget.inputs);
  });

  it("opens ?sample=MA-5 prefilled with both hand-calculated tables, reading nothing", async () => {
    const fetcher = serve();
    prefer("zh", true);
    render(<App />);
    const group = await screen.findByRole("group", { name: "管理会计" });
    expect(within(group).getByRole("link", { name: "弹性预算" }).getAttribute("href")).toBe(
      "#/management/flexible-budget",
    );
    const table = await budgetTable(zh);
    expect(rowText(table, "收入")).toBe(
      "收入88,000.0090,000.00108,000.00−2,000.00 不利−18,000.00 不利",
    );
    expect(rowText(table, "直接材料")).toBe(
      "直接材料30,450.0030,000.0036,000.00450.00 不利−6,000.00 有利",
    );
    expect(rowText(table, "固定制造费用")).toContain("500.00 不利0.00 持平");
    expect(rowText(table, "营业利润")).toBe(
      "营业利润19,310.0024,000.0031,200.00−4,690.00 不利−7,200.00 不利",
    );
    const overhead = screen.getByRole("table", { name: zh["flexibleBudget.overheadTable"] });
    expect(rowText(overhead, "变动制造费用耗费差异")).toBe("变动制造费用耗费差异260.00 不利");
    expect(rowText(overhead, "固定制造费用产量差异")).toBe("固定制造费用产量差异2,000.00 不利");
    expect(rowText(overhead, "合计")).toContain("2,920.00 不利");
    expect(
      screen.getByText(/标准工时 500\.00，预算工时 600\.00，固定费用率每工时 20\.00/u),
    ).toBeTruthy();
    expect(screen.getByText(zh["flexibleBudget.noJournal"])).toBeTruthy();
    expect(
      screen.getByRole("complementary", { name: zh["flexibleBudget.teachingTitle"] }),
    ).toBeTruthy();
    // FLAKE-16: the sample is the first state; the address is cleaned by a later effect.
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/flexible-budget"));
    const paths = fetcher.mock.calls.map(([url]) => new URL(String(url), "http://x").pathname);
    expect(paths.filter((path) => path.startsWith("/api/v1/ma"))).toEqual([]);
  });

  it("shows English words for each verdict and lets AI interpret only the inputs", async () => {
    const fetcher = serve();
    prefer("en", false);
    render(<App />);
    expect(rowText(await budgetTable(en), "Operating profit")).toContain(
      "−4,690.00 Unfavourable−7,200.00 Unfavourable",
    );
    expect(
      screen.queryByRole("complementary", { name: en["flexibleBudget.teachingTitle"] }),
    ).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: `✦ ${en["flexibleBudget.explain"]}` }));
    expect(await screen.findByText(interpretLabels.en.scopes.flexibleBudget.summary)).toBeTruthy();
    fireEvent.click(
      await screen.findByRole("button", { name: `✦ ${interpretLabels.en.demoSend}` }),
    );
    expect(await screen.findByText("演示解读：MA-1")).toBeTruthy();
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ month: string }];
    expect(sent).toEqual({
      company: "DEFAULT",
      month: sent.month,
      scope: { kind: "flexibleBudget", inputs: ma5FlexibleBudget.inputs },
      teaching: false,
      language: "en",
    });
    expect(sent.month).toMatch(/^\d{4}-\d{2}$/u);
  });

  const halfCent: readonly [FlexibleBudgetInputKey, string][] = [
    ["budgetUnits", "1"],
    ["actualUnits", "1"],
    ["standardHoursPerUnit", "1"],
    ["variableOverheadRate", "0.005"],
    ["actualHours", "2"],
    ["actualVariableOverhead", "0.01"],
  ];
  it.each([
    ["zh", zh, "变动制造费用耗费差异−0.01 持平（按未舍入差异判定）"],
    ["en", en, "Variable overhead spending−0.01 Even (judged before rounding)"],
  ] as const)(
    "%s: says a verdict was judged before rounding (D1157)",
    async (language, t, text) => {
      serve();
      prefer(language, false);
      render(<App />);
      await budgetTable(t);
      for (const [key, value] of halfCent) fireEvent.change(field(t, key), { target: { value } });
      const overhead = screen.getByRole("table", { name: t["flexibleBudget.overheadTable"] });
      const name = t["flexibleBudget.kind.variableSpending"];
      expect(rowText(overhead, name)).toBe(text);
      expect(rowText(overhead, t["flexibleBudget.kind.variableEfficiency"])).not.toContain(
        t["flexibleBudget.roundingNote"],
      );
    },
  );

  // AUDIT-12 (D1161) MA5-2: why a variance is exactly zero, below the overhead basis.
  const noteKeys = [
    "noFixedOverhead",
    "volumeAsBudgeted",
    "noVariableRate",
    "hoursAsStandard",
  ] as const;
  const noteCases: readonly [(typeof noteKeys)[number][], [FlexibleBudgetInputKey, string][]][] = [
    [["noFixedOverhead"], [["fixedOverheadBudget", "0"]]],
    [
      ["volumeAsBudgeted", "hoursAsStandard"],
      [
        ["actualUnits", "1200"],
        ["actualHours", "600"],
      ],
    ],
    [
      ["noVariableRate"],
      [
        ["variableOverheadRate", "0"],
        ["actualVariableOverhead", "0"],
      ],
    ],
  ];
  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)(
    "%s: notes each zero-variance reason, and none on the sample",
    async (language, t) => {
      serve();
      prefer(language, false);
      render(<App />);
      await budgetTable(t);
      const noteShown = (key: (typeof noteKeys)[number]) =>
        screen.queryByText(t[`flexibleBudget.note.${key}`]) !== null;
      expect(noteKeys.filter(noteShown)).toEqual([]);
      expect(document.querySelector(".flexible-budget-notes")).toBeNull();
      for (const [expected, changes] of noteCases) {
        fireEvent.click(screen.getByRole("button", { name: t["flexibleBudget.sample"] }));
        for (const [key, value] of changes) fireEvent.change(field(t, key), { target: { value } });
        expect(noteKeys.filter(noteShown)).toEqual(expected);
      }
    },
  );

  const boundaries: readonly [FlexibleBudgetInputKey, string, string, string][] = [
    ["actualMaterial", "30450.25", "30450.255", zh["flexibleBudget.issue.amount"]],
    ["actualHours", "520.123456", "520.1234567", zh["flexibleBudget.issue.quantity"]],
    [
      "actualFixedOverhead",
      "1000000000000",
      "1000000000000.01",
      zh["flexibleBudget.issue.too_large"],
    ],
    ["actualLabor", "0", "-0.01", zh["flexibleBudget.issue.amount"]],
    // Review 6196887673: as a double, 1000000000000.000001 rounds to the limit.
    [
      "actualHours",
      "1000000000000.000000",
      "1000000000000.000001",
      zh["flexibleBudget.issue.too_large"],
    ],
    ["budgetUnits", "0.000001", "0", zh["flexibleBudget.issue.not_positive"]],
    ["standardHoursPerUnit", "0.000001", "0", zh["flexibleBudget.issue.not_positive"]],
  ];
  it.each(boundaries)(
    "%s: %s is calculated, %s shows its issue and clears the tables",
    async (key, valid, invalid, issue) => {
      serve();
      prefer("zh", false);
      render(<App />);
      await budgetTable(zh);
      fireEvent.change(field(zh, key), { target: { value: valid } });
      expect(screen.getByRole("table", { name: zh["flexibleBudget.budgetTable"] })).toBeTruthy();
      expect(field(zh, key).getAttribute("aria-invalid")).toBeNull();
      fireEvent.change(field(zh, key), { target: { value: invalid } });
      expect(screen.queryByRole("table")).toBeNull();
      expect(
        screen.queryByRole("button", { name: `✦ ${zh["flexibleBudget.explain"]}` }),
      ).toBeNull();
      expect(field(zh, key).getAttribute("aria-invalid")).toBe("true");
      const describedBy = field(zh, key).getAttribute("aria-describedby") ?? "";
      expect(document.getElementById(describedBy)?.textContent).toBe(issue);
      expect(screen.getByText(zh["flexibleBudget.incomplete"])).toBeTruthy();
    },
  );

  it("starts empty without errors and fills MA-5 from the button; every control takes focus", async () => {
    window.history.replaceState(null, "", "/#/management/flexible-budget");
    serve();
    prefer("zh", false);
    render(<App />);
    const sample = await screen.findByRole("button", { name: zh["flexibleBudget.sample"] });
    expect(screen.queryByRole("table")).toBeNull();
    expect(document.querySelectorAll("[aria-invalid]")).toHaveLength(0);
    for (const key of flexibleBudgetInputKeys) {
      field(zh, key).focus();
      expect(document.activeElement).toBe(field(zh, key));
      expect(field(zh, key).tabIndex).toBe(0);
    }
    sample.focus();
    fireEvent.click(document.activeElement as HTMLElement);
    expect(await budgetTable(zh)).toBeTruthy();
    const explain = screen.getByRole("button", { name: `✦ ${zh["flexibleBudget.explain"]}` });
    explain.focus();
    expect(document.activeElement).toBe(explain);
  });

  it("has a label for every input, line, variance and verdict in both languages", () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
    const keys = [
      ...flexibleBudgetInputKeys.map((key) => `flexibleBudget.${key}`),
      ...flexibleBudgetRowKeys.map((key) => `flexibleBudget.row.${key}`),
      ...overheadVarianceKinds.map((kind) => `flexibleBudget.kind.${kind}`),
      ...["favourable", "unfavourable", "even"].map(
        (verdict) => `flexibleBudget.verdict.${verdict}`,
      ),
    ];
    for (const labels of [zh, en] as Record<string, string>[])
      for (const key of keys) expect(labels[key], key).toBeTruthy();
    for (const language of ["zh", "en"] as const)
      expect(interpretLabels[language].scopes.flexibleBudget.detail).toBeTruthy();
  });
});
