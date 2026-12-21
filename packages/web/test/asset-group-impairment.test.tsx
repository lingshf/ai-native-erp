// FAMA-55 (D1192): the asset group impairment page — FA-28's deep link with its summary and
// allocation table, what the page discloses, the field rules (case 15) with no stale result, the
// three keyboard operations on k (rules 24, 26), "载入教学样例 FA-28" by keyboard and the English page.
// The claim notes are in -claims, the ✦ state table in -state and the async events in -races and
// -loading.
import { fa28Inputs } from "@erp/core/textbook";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { assetGroupImpairmentEn as en } from "../src/asset-group-impairment/asset-group-impairment-labels-en.ts";
import { assetGroupImpairmentZh as zh } from "../src/asset-group-impairment/asset-group-impairment-labels.ts";
import {
  assetRow,
  assetValues,
  carrying,
  explain,
  type Field,
  field,
  issueOf,
  netFairValue,
  open,
  press,
  rangeIssue,
  rowCount,
  shown,
  summaryOf,
  type Text,
  tab,
  tooManyAssets,
  type,
} from "./asset-group-impairment-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** Problems leave no result on the page and block a closed ✦ with `reason`. */
function expectNoResult(reason: string = zh["agi.fixFields"]) {
  expect(rowCount()).toBe(0);
  expect(document.querySelector(".agi-summary")).toBeNull();
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
}

/** Typing into the focused field, as the keyboard does. */
const typeHere = (value: string) => type(document.activeElement as HTMLElement, value);
const sampleRows = fa28Inputs.assets.map(({ carrying, netFairValue }) => [
  carrying,
  netFairValue ?? "",
]);
const ASSET_MAX = "999999999.99";

describe("FAMA-55 asset group impairment page", () => {
  it("opens FA-28 from ?sample=FA-28: 1,600,000.00 before allocation, goodwill first, B capped", async () => {
    await open("?sample=FA-28");
    expect(summaryOf(zh["agi.recoverable"])).toBe(`4,000,000.00 ${zh["agi.basis.valueInUse"]}`);
    const summary = ["groupCarrying", "loss", "goodwillLoss", "assetLossTotal", "unallocated"];
    expect(summary.map((key) => summaryOf(zh[`agi.${key}` as keyof typeof zh]))).toEqual([
      "5,600,000.00",
      "1,600,000.00",
      "600,000.00",
      "1,000,000.00",
      "0.00",
    ]);
    expect(summaryOf(zh["agi.recognised"])).toBe("1,600,000.00");
    expect(rowCount()).toBe(3);
    expect(assetRow(1)).toEqual(["1,000,000.00", "—", "257,142.86", "742,857.14", ""]);
    expect(assetRow(2)).toEqual([
      "1,500,000.00",
      "1,400,000.00",
      "100,000.00",
      "1,400,000.00",
      zh["agi.capped"],
    ]);
    expect(assetRow(3)).toEqual(["2,500,000.00", "—", "642,857.14", "1,857,142.86", ""]);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/asset-group-impairment"));
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=FA-28", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.assetGroupImpairment;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["agi.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["agi.privacy"])).toBeTruthy();
  });

  it.each([
    ["k = 0", "count", "0", rangeIssue("1", "5")],
    ["k = 6", "count", "6", rangeIssue("1", "5")],
    ["k = 2.5", "count", "2.5", zh["agi.issue.whole"]],
    ["CA_1 = 0", "assets.0.carrying", "0", rangeIssue("0.01", ASSET_MAX)],
    ["CA_1 blank", "assets.0.carrying", "", zh["agi.issue.required"]],
    ["NF_1 = 1.234", "assets.0.netFairValue", "1.234", zh["agi.issue.amount"]],
    ["G = −1", "goodwill", "-1", rangeIssue("0.00", ASSET_MAX)],
  ] as const)(
    "15: %s is marked in red under its field; no result",
    async (_name, name: Field, text, issue) => {
      await open("?sample=FA-28");
      type(field(name), text);
      expect(issueOf(name)).toBe(issue);
      expect(field(name).getAttribute("aria-invalid")).toBe("true");
      expect(field(name).closest(".agi-field")?.querySelector(".ui-error-text")).toBeTruthy();
      expectNoResult();
    },
  );

  it("15: PV blank is not marked; it keeps the result hidden as an incomplete input", async () => {
    await open("?sample=FA-28");
    type(field("valueInUse"), "");
    expect(issueOf("valueInUse")).toBeUndefined();
    expectNoResult(zh["agi.incomplete"]);
  });

  it("GNF and every NF left empty are legal: the result shows", async () => {
    await open("?sample=FA-28");
    type(field("groupNetFairValue"), " ");
    type(netFairValue(2), "");
    expect(issueOf("groupNetFairValue")).toBeUndefined();
    expect(rowCount()).toBe(3);
    expect(summaryOf(zh["agi.recoverable"])).toBe(`4,000,000.00 ${zh["agi.basis.valueInUseOnly"]}`);
  });

  it("a wrong k keeps the asset rows of the last legal k", async () => {
    await open("?sample=FA-28");
    tooManyAssets();
    expect(assetValues()).toEqual(sampleRows);
    type(field("count"), "2.5");
    expect(assetValues()).toEqual(sampleRows);
    expectNoResult();
  });

  it("① k 3 → 5 by keyboard: two empty rows, carrying marked required, the first three kept, focus on k", async () => {
    await open("?sample=FA-28");
    field("valueInUse").focus();
    expect(tab()).toBe(field("count"));
    typeHere("5");
    expect(assetValues()).toEqual([...sampleRows, ["", ""], ["", ""]]);
    for (const n of [4, 5]) {
      expect(issueOf(`assets.${n - 1}.carrying`)).toBe(zh["agi.issue.required"]);
      expect(issueOf(`assets.${n - 1}.netFairValue`)).toBeUndefined();
    }
    expect(document.activeElement).toBe(field("count"));
    expectNoResult();
  });

  it("② k 5 → 2 by keyboard: rows 3–5 go, the first two are kept", async () => {
    await open("?sample=FA-28");
    field("count").focus();
    typeHere("5");
    typeHere("2");
    expect(assetValues()).toEqual(sampleRows.slice(0, 2));
    expect(carrying(3)).toBeNull();
    expect(document.activeElement).toBe(field("count"));
    expect(rowCount()).toBe(2);
  });

  it("③ Tab goes G, GNF, PV, k, CA_1, NF_1 … CA_k, NF_k, then 载入教学样例 FA-28", async () => {
    await open("?sample=FA-28");
    field("count").focus();
    typeHere("4");
    field("goodwill").focus();
    const scalars = [field("groupNetFairValue"), field("valueInUse"), field("count")];
    const cells = [1, 2, 3, 4].flatMap((n) => [carrying(n), netFairValue(n)]);
    for (const next of [...scalars, ...cells]) expect(tab()).toBe(next);
    expect(tab()).toBe(screen.getByRole("button", { name: zh["agi.sample"] }));
  });

  it("an empty page asks for every input and shows no result", async () => {
    await open();
    expect(assetValues()).toEqual([]);
    expectNoResult(zh["agi.incomplete"]);
  });

  it("Enter on 载入教学样例 FA-28 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = screen.getByRole("button", { name: zh["agi.sample"] });
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    const names = ["goodwill", "groupNetFairValue", "valueInUse"] as const;
    expect(names.map((name) => field(name).value)).toEqual(names.map((name) => fa28Inputs[name]));
    expect(field("count").value).toBe("3");
    expect(assetValues()).toEqual(sampleRows);
    expect(rowCount()).toBe(3);
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=FA-28", [], en);
    expect(screen.getByRole("heading", { name: en["agi.results"], level: 3 })).toBeTruthy();
    expect(assetRow(1)?.[2]).toBe("257,142.86");
    expect(summaryOf(en["agi.loss"])).toBe("1,600,000.00");
    expect(shown()).toContain(en["agi.capped"]);
    expect(explain(en).getAttribute("aria-label")).toBe("Interpret the asset group impairment");
  });
});
