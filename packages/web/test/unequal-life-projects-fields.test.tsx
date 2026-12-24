// FAMA-97 (D1362): the unequal-life projects page's field rules — n1–n11 marked under their
// fields with no result, n1's cleared IA naming 项目 A 原始投资, the bounds stated from the core's
// range, the 21-character CA and a trimmed 20-character one, IA 100000.00, IA 0100000 and nA 03
// read as the sample's while nA 3.0, k 10% and CB 40000.001 are invalid (a′), the Tab order
// through all seven fields, the numeric keyboard for the two lives and the decimal one for the
// other five, the reason naming the first empty or marked field in Tab order (D1280 ②, as FA-36)
// and the same ulp.* keys in both languages. As FAMA-95's gradual-supply-fields.test.tsx.
import { unequalLifeProjectsFields } from "@erp/core/contracts/unequal-life-projects";
import { ma45FieldErrors, ma45Inputs, withMa45 } from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { unequalLifeProjectsZh as zh } from "../src/unequal-life-projects/unequal-life-projects-labels.ts";
import { unequalLifeProjectsEn as en } from "../src/unequal-life-projects/unequal-life-projects-labels-en.ts";
import {
  expectFieldErrors,
  fieldErrorCases,
  fieldErrorNames,
} from "./unequal-life-projects-field-cases.ts";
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
} from "./unequal-life-projects-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** The sample's table, as a value that reads as MA-45 must show. */
const expectSample = () => {
  expect(invalidMarks()).toHaveLength(0);
  expect(resultTable()).toEqual(sampleRows);
};
const padded = (width: number) => ma45Inputs.annualCashFlowA.padStart(width, "0");

describe("FAMA-97 unequal-life projects field rules", () => {
  it("names every field-error case", () => {
    expect(fieldErrorNames).toBe(ma45FieldErrors.length);
  });

  it.each(fieldErrorCases)(
    "%s: every issue is marked under its field at once; no result and no rule",
    async (_n, errors) => {
      await expectFieldErrors(errors);
    },
  );

  it("n1: a cleared IA names 项目 A 原始投资 in ✦'s title and the page's note", async () => {
    await open();
    fill(withMa45({ investmentA: "" }));
    expect(issueOf("investmentA")).toBeUndefined();
    expect(explain().title).toBe("还缺“项目 A 原始投资”，填完全部输入即显示结果。");
    expect(blockedNote()).toBe(explain().title);
  });

  it("n7–n10 state the core's bounds, digits grouped", async () => {
    await open();
    fill(withMa45({ investmentA: "0" }));
    expect(issueOf("investmentA")).toBe("须在 0.01 到 9,999,999.99 之间。");
    fill(withMa45({ lifeB: "21" }));
    expect(issueOf("lifeB")).toBe("须在 1 到 20 之间。");
    fill(withMa45({ discountRate: "0.99" }));
    expect(issueOf("discountRate")).toBe("须在 1.00 到 50.00 之间。");
    fill(withMa45({ annualCashFlowB: "10000000" }));
    expect(issueOf("annualCashFlowB")).toBe("须在 0.01 到 9,999,999.99 之间。");
  });

  it("CA of exactly 20 characters is valid, even with spaces around it; 21 are invalid", async () => {
    await open();
    fill(withMa45({ annualCashFlowA: padded(20) }));
    expectSample();
    fill(withMa45({ annualCashFlowA: `  ${padded(20)}  ` }));
    expectSample();
    fill(withMa45({ annualCashFlowA: padded(21) }));
    expect(issueOf("annualCashFlowA")).toBe(zh["ulp.issue.invalid"]);
    expectNoResult(fixReason("annualCashFlowA"));
  });

  it.each([
    ["IA 100000.00", { investmentA: "100000.00" }],
    ["IA 0100000", { investmentA: "0100000" }],
    ["nA 03", { lifeA: "03" }],
  ] as const)("%s is the sample's (a′)", async (_case, change) => {
    await open();
    fill(withMa45(change));
    expectSample();
  });

  it.each([
    ["nA 3.0", "lifeA", "3.0", "ulp.issue.whole"],
    ["k 10%", "discountRate", "10%", "ulp.issue.invalid"],
    ["CB 40000.001", "annualCashFlowB", "40000.001", "ulp.issue.invalid"],
  ] as const)("%s is invalid (a′)", async (_case, name, value, words) => {
    await open();
    fill(withMa45({ [name]: value }));
    expect(issueOf(name)).toBe(zh[words]);
    expectNoResult(fixReason(name));
  });
});

describe("FAMA-97 unequal-life projects Tab order, keyboards and keys", () => {
  it("Tab goes IA, CA, nA, IB, CB, nB, k, then 载入 MA-45, then ✦", async () => {
    await open();
    input("investmentA").focus();
    const reached = [document.activeElement];
    for (let step = 0; step < unequalLifeProjectsFields.length + 1; step += 1)
      reached.push(tab() ?? null);
    expect(reached).toEqual([...unequalLifeProjectsFields.map(input), sampleButton(), explain()]);
    expect(unequalLifeProjectsFields).toEqual([
      "investmentA",
      "annualCashFlowA",
      "lifeA",
      "investmentB",
      "annualCashFlowB",
      "lifeB",
      "discountRate",
    ]);
    expect(sampleButton().textContent).toBe("载入教学样例 MA-45");
  });

  it.each(["lifeA", "lifeB"] as const)(
    "%s, a whole number, takes the numeric keyboard",
    async (name) => {
      await open();
      expect(input(name).getAttribute("inputmode")).toBe("numeric");
    },
  );

  it.each(unequalLifeProjectsFields.filter((name) => !name.startsWith("life")))(
    "%s takes the decimal keyboard",
    async (name) => {
      await open();
      expect(input(name).getAttribute("inputmode")).toBe("decimal");
    },
  );

  it("names the same ulp.* keys in Chinese and English (code readability)", () => {
    const keys = (text: Text) => Object.keys(text).sort();
    expect(keys(en)).toEqual(keys(zh));
    expect(keys(zh).every((key) => key.startsWith("ulp."))).toBe(true);
  });
});

describe("FAMA-97 unequal-life projects field reasons", () => {
  it("an empty page asks for every input, names 项目 A 原始投资 and shows no result", async () => {
    await open();
    for (const name of unequalLifeProjectsFields) expect(input(name).value).toBe("");
    expect(invalidMarks()).toHaveLength(0);
    expectNoResult(missingReason("investmentA"));
  });

  it("names the first empty field in Tab order, then the next as each is filled", async () => {
    await open();
    for (const name of unequalLifeProjectsFields) {
      expectNoResult(missingReason(name));
      type(input(name), ma45Inputs[name]);
    }
    expect(resultTable()).toEqual(sampleRows);
    expect(explain().title).toBe("");
    expect(blockedNote()).toBe(zh["ulp.privacy"]);
  });

  it.each([
    ["an empty field before it", { investmentA: "", discountRate: "10.001" }, "discountRate"],
    ["a later marked field", { investmentA: "", lifeA: "-1", lifeB: "1e3" }, "lifeA"],
  ] as const)("names the first marked field despite %s", async (_case, change, field) => {
    await open();
    fill(withMa45(change));
    expectNoResult(fixReason(field));
  });

  it("names the English label in English, in curly quotes", async () => {
    await open("", [], en);
    expect(explain(en).title).toBe(
      `\u201C${en["ulp.investmentA"]}\u201D is missing; fill in every input to see the result.`,
    );
    fill(withMa45({ discountRate: "1.234" }));
    expect(explain(en).title).toBe(`Fix \u201C${en["ulp.discountRate"]}\u201D first.`);
  });
});
