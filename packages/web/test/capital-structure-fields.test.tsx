// FAMA-99 (D1365): the capital structure page's field rules — n1–n12 marked under their fields
// with no result, n1's cleared EBIT naming 息税前利润 EBIT, the bounds stated from the core's
// range, the 21-character D2 and a trimmed 20-character one, EBIT 5000000.00, EBIT 05000000 and
// β1 1.20 read as the sample's while T 25%, D3 -100 and β1 1.205 are invalid (a′), the Tab order
// through all thirteen fields, the decimal keyboard for every one, the reason naming the first
// empty or marked field in Tab order (D1280 ②, as FA-36) and the same csd.* keys in both
// languages. As FAMA-97's unequal-life-projects-fields.test.tsx.
import { capitalStructureFields } from "@erp/core/contracts/capital-structure";
import { ma46FieldErrors, ma46Inputs, withMa46 } from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { capitalStructureZh as zh } from "../src/capital-structure/capital-structure-labels.ts";
import { capitalStructureEn as en } from "../src/capital-structure/capital-structure-labels-en.ts";
import {
  expectFieldErrors,
  fieldErrorCases,
  fieldErrorNames,
} from "./capital-structure-field-cases.ts";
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
  planTables,
  sampleButton,
  sampleRows,
  type Text,
  tab,
  type,
} from "./capital-structure-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** The sample's tables, as a value that reads as MA-46 must show. */
const expectSample = () => {
  expect(invalidMarks()).toHaveLength(0);
  expect(planTables()).toEqual(sampleRows);
};
const padded = (width: number) => ma46Inputs.debt2.padStart(width, "0");

describe("FAMA-99 capital structure field rules", () => {
  it("names every field-error case", () => {
    expect(fieldErrorNames).toBe(ma46FieldErrors.length);
  });

  it.each(fieldErrorCases)(
    "%s: every issue is marked under its field at once; no result and no rule",
    async (_n, errors) => {
      await expectFieldErrors(errors);
    },
  );

  it("n1: a cleared EBIT names 息税前利润 EBIT in ✦'s title and the page's note", async () => {
    await open();
    fill(withMa46({ ebit: "" }));
    expect(issueOf("ebit")).toBeUndefined();
    expect(explain().title).toBe("还缺“息税前利润 EBIT”，填完全部输入即显示结果。");
    expect(blockedNote()).toBe(explain().title);
  });

  it("n7–n12 state the core's bounds, digits grouped", async () => {
    await open();
    const bounds = [
      ["ebit", "0", "须在 0.01 到 999,999,999.99 之间。"],
      ["beta3", "0", "须在 0.01 到 5.00 之间。"],
      ["riskFree", "20.01", "须在 0.00 到 20.00 之间。"],
      ["debtRate1", "30.01", "须在 0.00 到 30.00 之间。"],
      ["taxRate", "50.01", "须在 0.00 到 50.00 之间。"],
      ["marketReturn", "40.01", "须在 0.00 到 40.00 之间。"],
      ["debt3", "1000000000", "须在 0.00 到 999,999,999.99 之间。"],
    ] as const;
    for (const [name, value, words] of bounds) {
      fill(withMa46({ [name]: value }));
      expect(issueOf(name), name).toBe(words);
    }
  });

  it("D2 of exactly 20 characters is valid, even with spaces around it; 21 are invalid", async () => {
    await open();
    fill(withMa46({ debt2: padded(20) }));
    expectSample();
    fill(withMa46({ debt2: `  ${padded(20)}  ` }));
    expectSample();
    fill(withMa46({ debt2: padded(21) }));
    expect(issueOf("debt2")).toBe(zh["csd.issue.invalid"]);
    expectNoResult(fixReason("debt2"));
  });

  it.each([
    ["EBIT 5000000.00", { ebit: "5000000.00" }],
    ["EBIT 05000000", { ebit: "05000000" }],
    ["β1 1.20", { beta1: "1.20" }],
    ["D2 10000000.0", { debt2: " 10000000.0 " }],
  ] as const)("%s is the sample's (a′)", async (_case, change) => {
    await open();
    fill(withMa46(change));
    expectSample();
  });

  it.each([
    ["T 25%", "taxRate", "25%"],
    ["D3 -100", "debt3", "-100"],
    ["β1 1.205", "beta1", "1.205"],
    ["Rf 1e3", "riskFree", "1e3"],
  ] as const)("%s is invalid (a′)", async (_case, name, value) => {
    await open();
    fill(withMa46({ [name]: value }));
    expect(issueOf(name)).toBe(zh["csd.issue.invalid"]);
    expectNoResult(fixReason(name));
  });
});

describe("FAMA-99 capital structure Tab order, keyboards and keys", () => {
  it("Tab goes through the thirteen fields, then 载入 MA-46, then ✦", async () => {
    await open();
    input("ebit").focus();
    const reached = [document.activeElement];
    for (let step = 0; step < capitalStructureFields.length + 1; step += 1)
      reached.push(tab() ?? null);
    expect(reached).toEqual([...capitalStructureFields.map(input), sampleButton(), explain()]);
    expect(capitalStructureFields).toEqual([
      "ebit",
      "taxRate",
      "riskFree",
      "marketReturn",
      "debt1",
      "debtRate1",
      "beta1",
      "debt2",
      "debtRate2",
      "beta2",
      "debt3",
      "debtRate3",
      "beta3",
    ]);
    expect(sampleButton().textContent).toBe("载入教学样例 MA-46");
  });

  it.each(capitalStructureFields)("%s takes the decimal keyboard", async (name) => {
    await open();
    expect(input(name).getAttribute("inputmode")).toBe("decimal");
  });

  it("names the same csd.* keys in Chinese and English (code readability)", () => {
    const keys = (text: Text) => Object.keys(text).sort();
    expect(keys(en)).toEqual(keys(zh));
    expect(keys(zh).every((key) => key.startsWith("csd."))).toBe(true);
  });
});

describe("FAMA-99 capital structure field reasons", () => {
  it("an empty page asks for every input, names 息税前利润 EBIT and shows no result", async () => {
    await open();
    for (const name of capitalStructureFields) expect(input(name).value).toBe("");
    expect(invalidMarks()).toHaveLength(0);
    expectNoResult(missingReason("ebit"));
  });

  it("names the first empty field in Tab order, then the next as each is filled", async () => {
    await open();
    for (const name of capitalStructureFields) {
      expectNoResult(missingReason(name));
      type(input(name), ma46Inputs[name]);
    }
    expect(planTables()).toEqual(sampleRows);
    expect(explain().title).toBe("");
    expect(blockedNote()).toBe(zh["csd.privacy"]);
  });

  it.each([
    ["an empty field before it", { ebit: "", beta3: "1.801" }, "beta3"],
    ["a later marked field", { ebit: "", taxRate: "-1", debt2: "1e3" }, "taxRate"],
  ] as const)("names the first marked field despite %s", async (_case, change, field) => {
    await open();
    fill(withMa46(change));
    expectNoResult(fixReason(field));
  });

  it("names the English label in English, in curly quotes", async () => {
    await open("", [], en);
    expect(explain(en).title).toBe(
      `\u201C${en["csd.ebit"]}\u201D is missing; fill in every input to see the result.`,
    );
    fill(withMa46({ beta2: "1.234" }));
    expect(explain(en).title).toBe(`Fix \u201C${en["csd.beta2"]}\u201D first.`);
  });
});
