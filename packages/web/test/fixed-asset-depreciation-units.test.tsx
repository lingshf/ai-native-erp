// FAMA-40 (D1091): units of production on the depreciation page, its state table row by row.
import { fa20FixedAssetDepreciation as fa20 } from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fixedAssetDepreciationZh as zh } from "../src/fixed-assets/fixed-asset-depreciation-labels.ts";
import { response } from "./trade-orders-fixtures.ts";
import { at, explain, field, summary, table } from "./fixed-asset-depreciation-support.ts";
import {
  backFromAnswered,
  changed,
  choose,
  enter,
  open,
  panel,
  resend,
  sentScope,
  usedUp,
} from "./fixed-asset-depreciation-units-support.tsx";

beforeEach(() => at("?sample=FA-20"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const units = ["totalUnits", "priorUnits", "periodUnits"] as const;
const unitsField = (key: (typeof units)[number]) =>
  screen.queryByLabelText(zh[`depreciation.field.${key}`]);
const issue = (key: string) => document.getElementById(`depreciation-${key}-issue`)?.textContent;
const blocked = () => document.getElementById("depreciation-blocked")?.textContent;
const unitsBlock = () =>
  screen.queryByRole("heading", { name: zh["depreciation.method.unitsOfProduction"] });
const entryHeading = (key: "depreciation.section.entry" | "depreciation.section.periodEntry") =>
  screen.queryByRole("heading", { name: zh[key] });
const rounding = { cost: "100000.00", residualValue: "0.00" };

describe("units of production state table: hidden, unfilled and valid (FAMA-40)", () => {
  it("yearly method: the units are hidden, kept on the page and never sent", async () => {
    const fetcher = await open();
    for (const key of units) expect(unitsField(key)).toBeNull();
    enter(rounding, ["30000", "10000", "10000"]);
    choose("doubleDeclining");
    for (const key of units) expect(unitsField(key)).toBeNull();
    expect(explain(zh).hasAttribute("aria-disabled")).toBe(false);
    expect(table(zh, "detailTable", "doubleDeclining")).toBeTruthy();
    expect(entryHeading("depreciation.section.entry")).toBeTruthy();
    expect(await sentScope(fetcher)).toEqual({
      kind: "fixedAssetDepreciation",
      inputs: { ...fa20.inputs, ...rounding },
    });
    choose("unitsOfProduction");
    expect(units.map((key) => (unitsField(key) as HTMLInputElement).value)).toEqual([
      "30000",
      "10000",
      "10000",
    ]);
  });

  it("units of production, unfilled: required beside each, ✦ blocked, the comparison stays", async () => {
    await open();
    choose("unitsOfProduction");
    for (const key of units) {
      expect((unitsField(key) as HTMLInputElement).value).toBe("");
      expect(issue(key)).toBe(zh["depreciation.issue.required"]);
    }
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
    expect(blocked()).toBe(`${zh["depreciation.incomplete"]} ${zh["depreciation.explainBlocked"]}`);
    expect(table(zh, "comparisonTable")).toBeTruthy();
    expect(unitsBlock()).toBeNull();
    expect(entryHeading("depreciation.section.entry")).toBeNull();
  });

  it("units of production, valid: the period block and entry, sent with the three units", async () => {
    const fetcher = await open();
    enter(rounding, ["30000", "10000", "10000"]);
    expect(summary(zh["depreciation.units.periodDepreciation"])).toBe("33,333.34");
    expect(summary(zh["depreciation.units.unitRateShown"])).toBe("3.3333");
    expect(summary(zh["depreciation.units.priorAccumulated"])).toBe("33,333.33");
    expect(summary(zh["depreciation.units.accumulated"])).toBe("66,666.67");
    expect(unitsBlock()).toBeTruthy();
    expect(screen.getByText(zh["depreciation.rule.unitsOfProduction"])).toBeTruthy();
    expect(table(zh, "comparisonTable")).toBeTruthy();
    expect(screen.queryByRole("table", { name: /逐年明细/u })).toBeNull();
    expect(
      screen.getByRole("table", { name: zh["depreciation.section.periodEntry"] }),
    ).toBeTruthy();
    expect(await sentScope(fetcher)).toEqual({
      kind: "fixedAssetDepreciation",
      inputs: {
        ...rounding,
        usefulLifeYears: fa20.inputs.usefulLifeYears,
        method: "unitsOfProduction",
        totalUnits: "30000",
        priorUnits: "10000",
        periodUnits: "10000",
      },
    });
  });

  it("units of production, the period at 0 (case 4): no entry, said in words", async () => {
    await open();
    enter({ cost: "300000.00", residualValue: "15000.00" }, ["500000", "0", "0"]);
    expect(entryHeading("depreciation.section.periodEntry")).toBeTruthy();
    expect(screen.getByText(zh["depreciation.noPeriodEntry"])).toBeTruthy();
    expect(
      screen.queryByRole("table", { name: zh["depreciation.section.periodEntry"] }),
    ).toBeNull();
  });
});

describe("units of production state table: issues and switching back (FAMA-40)", () => {
  it("a field issue (case 5 and prior above total): named beside it, results hidden", async () => {
    await open();
    enter(usedUp, ["1000", "900", "101"]);
    expect(issue("periodUnits")).toBe(zh["depreciation.issue.aboveTotal"]);
    expect(table(zh, "comparisonTable")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
    expect(blocked()).toBe(`${zh["depreciation.fixFields"]} ${zh["depreciation.explainBlocked"]}`);
    fireEvent.change(field(zh, "priorUnits"), { target: { value: "1001" } });
    expect(issue("priorUnits")).toBe(zh["depreciation.issue.aboveTotal"]);
    fireEvent.change(field(zh, "totalUnits"), { target: { value: "1000000000" } });
    expect(issue("totalUnits")).toBe("不能超过 999999999。");
  });

  it("back to a yearly method: the yearly view, the panel kept and marked as changed", async () => {
    const fetcher = await open();
    enter(usedUp, ["1000", "900", "100"]);
    await sentScope(fetcher);
    await vi.waitFor(() => expect(panel()).toBeTruthy());
    expect(changed()).toBeNull();
    choose("straightLine");
    expect(panel()).toBeTruthy();
    expect(changed()?.querySelector(".text")?.textContent).toBe("结果已更新，请重新解读");
    for (const key of units) expect(unitsField(key)).toBeNull();
    expect(unitsBlock()).toBeNull();
    expect(table(zh, "detailTable", "straightLine")).toBeTruthy();
    expect(entryHeading("depreciation.section.entry")).toBeTruthy();
    expect(explain(zh).hasAttribute("aria-disabled")).toBe(false);
    expect(await resend(fetcher, response({ status: "answer", text: "直线法解读" }), 2)).toEqual({
      kind: "fixedAssetDepreciation",
      inputs: { ...fa20.inputs, ...usedUp, method: "straightLine" },
    });
    expect(await screen.findByText("直线法解读")).toBeTruthy();
    expect(changed()).toBeNull();
    expect(panel()).toBeTruthy();
    fireEvent.change(field(zh, "cost"), { target: { value: "20000.00" } });
    expect(panel()).toBeNull();
  });

  it("the notice stays on the old answer and on a failed re-send", async () => {
    const { fetcher, oldAnswer } = await backFromAnswered();
    (oldAnswer.closest("article") as HTMLElement).focus();
    expect(changed()).toBeTruthy();
    await resend(fetcher, response({}, 500), 2);
    await vi.waitFor(() => expect(screen.getByRole("alert")).toBeTruthy());
    expect(changed()).toBeTruthy();
    await resend(fetcher, response({ status: "answer", text: "直线法解读" }), 3);
    await vi.waitFor(() => expect(changed()).toBeNull());
  });

  it("a re-send's answer clears the notice wherever focus is: moved to a field, not edited", async () => {
    const { fetcher } = await backFromAnswered();
    let reply = (_: Response) => {};
    await resend(fetcher, new Promise<Response>((resolve) => (reply = resolve)), 2);
    const cost = field(zh, "cost");
    cost.focus();
    reply(response({ status: "answer", text: "直线法解读" }));
    expect(await screen.findByText("直线法解读")).toBeTruthy();
    await vi.waitFor(() => expect(changed()).toBeNull());
    expect(document.activeElement).toBe(cost);
  });

  it("between yearly methods or from unfilled units: no notice, the old answer dropped", async () => {
    const fetcher = await open();
    await sentScope(fetcher);
    await vi.waitFor(() => expect(panel()).toBeTruthy());
    choose("sumOfYears");
    expect(panel()).toBeNull();
    expect(changed()).toBeNull();
    choose("unitsOfProduction");
    choose("straightLine");
    expect(changed()).toBeNull();
  });
});
