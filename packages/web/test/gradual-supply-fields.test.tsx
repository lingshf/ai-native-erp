// FAMA-95 (D1353): the gradual supply page's field rules — n1–n10 marked under their fields with no
// result, n1's cleared D naming 年需要量（件）, the bounds stated from the core's range, the
// 21-character Km and a trimmed 20-character one, Km 600.00, Km 0600 and D 03600 read as the
// sample's while D 3600.0, r 20% and Kb 10.001 are invalid (a′), the Tab order through all eight
// fields, the numeric keyboard for D and the decimal one for the other seven, the reason naming
// the first empty or marked field in Tab order (D1280 ②, as FA-36) and the same gs.* keys in both
// languages. As FAMA-93's safety-stock-cost-fields.test.tsx and -level-fields.test.tsx.
import { gradualSupplyFields } from "@erp/core/contracts/gradual-supply";
import { ma44FieldErrors, ma44Inputs, withMa44 } from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { gradualSupplyZh as zh } from "../src/gradual-supply/gradual-supply-labels.ts";
import { gradualSupplyEn as en } from "../src/gradual-supply/gradual-supply-labels-en.ts";
import {
  expectFieldErrors,
  fieldErrorCases,
  fieldErrorNames,
} from "./gradual-supply-field-cases.ts";
import {
  blockedNote,
  expectNoResult,
  explain,
  fill,
  fixReason,
  input,
  invalidMarks,
  issueOf,
  missingReason,
  open,
  resultTable,
  sampleButton,
  sampleRows,
  type Text,
  tab,
  type,
} from "./gradual-supply-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** The sample's table, as a value that reads as MA-44 must show. */
const expectSample = () => {
  expect(invalidMarks()).toHaveLength(0);
  expect(resultTable()).toEqual(sampleRows);
};
const padded = (width: number) => ma44Inputs.setupCost.padStart(width, "0");

describe("FAMA-95 gradual supply field rules", () => {
  it("names every field-error case", () => {
    expect(fieldErrorNames).toBe(ma44FieldErrors.length);
  });

  it.each(fieldErrorCases)(
    "%s: every issue is marked under its field at once; no result and no rule",
    async (_n, errors) => {
      await expectFieldErrors(errors);
    },
  );

  it("n1: a cleared D names 年需要量（件） in ✦'s title and the page's note", async () => {
    await open();
    fill(withMa44({ annualDemand: "" }));
    expect(issueOf("annualDemand")).toBeUndefined();
    expect(explain().title).toBe("还缺“年需要量（件）”，填完全部输入即显示结果。");
    expect(blockedNote()).toBe(explain().title);
  });

  it("n7–n10 state the core's bounds, digits grouped", async () => {
    await open();
    fill(withMa44({ annualDemand: "0" }));
    expect(issueOf("annualDemand")).toBe("须在 1 到 9,999,999 之间。");
    fill(withMa44({ carryingRate: "100.01" }));
    expect(issueOf("carryingRate")).toBe("须在 0.01 到 100.00 之间。");
    fill(withMa44({ dailyOutput: "0" }));
    expect(issueOf("dailyOutput")).toBe("须在 0.01 到 999,999.99 之间。");
    fill(withMa44({ makeUnitCost: "1000000" }));
    expect(issueOf("makeUnitCost")).toBe("须在 0.01 到 999,999.99 之间。");
  });

  it("Km of exactly 20 characters is valid, even with spaces around it; 21 are invalid", async () => {
    await open();
    fill(withMa44({ setupCost: padded(20) }));
    expectSample();
    fill(withMa44({ setupCost: `  ${padded(20)}  ` }));
    expectSample();
    fill(withMa44({ setupCost: padded(21) }));
    expect(issueOf("setupCost")).toBe(zh["gs.issue.invalid"]);
    expectNoResult(fixReason("setupCost"));
  });

  it.each([
    ["Km 600.00", { setupCost: "600.00" }],
    ["Km 0600", { setupCost: "0600" }],
    ["D 03600", { annualDemand: "03600" }],
  ] as const)("%s is the sample's (a′)", async (_case, change) => {
    await open();
    fill(withMa44(change));
    expectSample();
  });

  it.each([
    ["D 3600.0", "annualDemand", "3600.0", "gs.issue.whole"],
    ["r 20%", "carryingRate", "20%", "gs.issue.invalid"],
    ["Kb 10.001", "orderCost", "10.001", "gs.issue.invalid"],
  ] as const)("%s is invalid (a′)", async (_case, name, value, words) => {
    await open();
    fill(withMa44({ [name]: value }));
    expect(issueOf(name)).toBe(zh[words]);
    expectNoResult(fixReason(name));
  });
});

describe("FAMA-95 gradual supply Tab order, keyboards and keys", () => {
  it("Tab goes D, d, r, Km, Um, p, Kb, Ub, then 载入 MA-44, then ✦", async () => {
    await open();
    input("annualDemand").focus();
    const reached = [document.activeElement];
    for (let step = 0; step < gradualSupplyFields.length + 1; step += 1)
      reached.push(tab() ?? null);
    expect(reached).toEqual([...gradualSupplyFields.map(input), sampleButton(), explain()]);
    expect(gradualSupplyFields).toEqual([
      "annualDemand",
      "dailyUsage",
      "carryingRate",
      "setupCost",
      "makeUnitCost",
      "dailyOutput",
      "orderCost",
      "buyUnitPrice",
    ]);
    expect(sampleButton().textContent).toBe("载入教学样例 MA-44");
  });

  it("D, a whole number, takes the numeric keyboard", async () => {
    await open();
    expect(input("annualDemand").getAttribute("inputmode")).toBe("numeric");
  });

  it.each(gradualSupplyFields.slice(1))("%s takes the decimal keyboard", async (name) => {
    await open();
    expect(input(name).getAttribute("inputmode")).toBe("decimal");
  });

  it("names the same gs.* keys in Chinese and English (code readability)", () => {
    const keys = (text: Text) => Object.keys(text).sort();
    expect(keys(en)).toEqual(keys(zh));
    expect(keys(zh).every((key) => key.startsWith("gs."))).toBe(true);
  });
});

describe("FAMA-95 gradual supply field reasons", () => {
  it("an empty page asks for every input, names 年需要量（件） and shows no result", async () => {
    await open();
    for (const name of gradualSupplyFields) expect(input(name).value).toBe("");
    expect(invalidMarks()).toHaveLength(0);
    expectNoResult(missingReason("annualDemand"));
  });

  it("names the first empty field in Tab order, then the next as each is filled", async () => {
    await open();
    for (const name of gradualSupplyFields) {
      expectNoResult(missingReason(name));
      type(input(name), ma44Inputs[name]);
    }
    expect(resultTable()).toEqual(sampleRows);
    expect(explain().title).toBe("");
    expect(blockedNote()).toBe(zh["gs.privacy"]);
  });

  it.each([
    ["an empty field before it", { annualDemand: "", buyUnitPrice: "4.001" }, "buyUnitPrice"],
    [
      "a later marked field",
      { annualDemand: "", carryingRate: "-1", orderCost: "1e3" },
      "carryingRate",
    ],
  ] as const)("names the first marked field despite %s", async (_case, change, field) => {
    await open();
    fill(withMa44(change));
    expectNoResult(fixReason(field));
  });

  it("names the English label in English, in curly quotes", async () => {
    await open("", [], en);
    expect(explain(en).title).toBe(
      `\u201C${en["gs.annualDemand"]}\u201D is missing; fill in every input to see the result.`,
    );
    fill(withMa44({ carryingRate: "1.234" }));
    expect(explain(en).title).toBe(`Fix \u201C${en["gs.carryingRate"]}\u201D first.`);
  });
});
