// FAMA-81 (D1319): the short-term-financing page's field rules — n1–n4 and the rest marked under
// their fields with no stale result, k at 20/21 characters and trimmed before it is measured, r
// 12.0 and 012 and N 030 read as the sample's (a′), the two day counts asking for whole numbers,
// and the reason naming the first empty or marked field in Tab order (D1280 ②, as FA-36), in
// Chinese and English. Split from short-term-financing.test.tsx (task book: new files ≤ 250 lines).
import {
  type ShortTermFinancingField,
  shortTermFinancingFieldRange,
  shortTermFinancingFieldWhole,
  shortTermFinancingFields,
} from "@erp/core/contracts/short-term-financing";
import { ma37FieldErrors, ma37Inputs, withMa37 } from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { decimalText } from "../src/management/page-text.ts";
import { shortTermFinancingEn as en } from "../src/short-term-financing/short-term-financing-labels-en.ts";
import { shortTermFinancingZh as zh } from "../src/short-term-financing/short-term-financing-labels.ts";
import {
  blockedNote,
  comparison,
  expectNoResult,
  explain,
  fill,
  fixReason,
  input,
  issueOf,
  missingReason,
  open,
  rules,
  sampleComparison,
  type,
} from "./short-term-financing-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const fields = shortTermFinancingFields;
const invalidMarks = () => document.querySelectorAll("[aria-invalid='true']");

/** What the page says for an issue's field and code; `required` is never marked. */
function issueWords(issue: string) {
  const [field, code] = issue.split(" ") as [ShortTermFinancingField, string];
  if (code === "invalid")
    return zh[shortTermFinancingFieldWhole(field) ? "stf.issue.whole" : "stf.issue.invalid"];
  const [min, max] = shortTermFinancingFieldRange(field);
  return zh["stf.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));
}

const caseNames = [
  "n1 (N 30.5)",
  "n2 (d 0)",
  "n3 (r 12%)",
  "n4 (k empty)",
  "N 30.0",
  "D −0",
  "d 100",
  "k 100",
  "r 100.01",
  "r 12.001",
  "N 0",
  "D 366",
  "k 21 characters",
  "e with r empty",
  "several at once",
];

describe("FAMA-81 short-term-financing field rules", () => {
  it("names every field-error case", () => {
    expect(caseNames).toHaveLength(ma37FieldErrors.length);
  });

  it.each(ma37FieldErrors.map((errors, at) => [caseNames[at], errors] as const))(
    "%s: every issue is marked under its field at once; no result and no rule",
    async (_n, errors) => {
      await open();
      fill(errors.inputs);
      const marked = errors.issues.filter((issue) => !issue.endsWith(" required"));
      for (const issue of marked) {
        const [name] = issue.split(" ") as [ShortTermFinancingField];
        expect(issueOf(name), issue).toBe(issueWords(issue));
        expect(input(name).getAttribute("aria-invalid")).toBe("true");
      }
      expect(invalidMarks()).toHaveLength(marked.length);
      // e with r empty: with a field problem the whole-set rule is not judged.
      expect(rules()).toEqual([]);
      // D1280 ②: a marked field is named before any empty one.
      const first = (marked[0] ?? errors.issues[0])?.split(" ")[0] as ShortTermFinancingField;
      expectNoResult(marked.length > 0 ? fixReason(first) : missingReason(first));
    },
  );

  it("k of exactly 20 characters is valid, even with spaces around it; 21 are invalid", async () => {
    await open();
    fill(withMa37({ compensatingBalance: "20.00".padStart(20, "0") }));
    expect(invalidMarks()).toHaveLength(0);
    expect(comparison()).toEqual(sampleComparison);
    fill(withMa37({ compensatingBalance: `  ${"20.00".padStart(20, "0")}  ` }));
    expect(invalidMarks()).toHaveLength(0);
    expect(comparison()).toEqual(sampleComparison);
    fill(withMa37({ compensatingBalance: "20.00".padStart(21, "0") }));
    expect(issueOf("compensatingBalance")).toBe(zh["stf.issue.invalid"]);
    expectNoResult(fixReason("compensatingBalance"));
  });

  it.each([
    ["r 12.0", { loanRate: "12.0" }],
    ["r 012", { loanRate: "012" }],
    ["N 030", { creditDays: "030" }],
  ] as const)("%s is the sample's (a′)", async (_case, change) => {
    await open();
    fill(withMa37(change));
    expect(invalidMarks()).toHaveLength(0);
    expect(comparison()).toEqual(sampleComparison);
  });

  it("r 12% asks for a number with at most two places (n3)", async () => {
    await open();
    fill(withMa37({ loanRate: "12%" }));
    expect(issueOf("loanRate")).toBe("请输入数字，最多 2 位小数、20 个字符。");
    expect(explain().title).toBe("先修正“短期借款名义年利率（%）”。");
  });

  it("N 30.5 asks for a whole number (n1)", async () => {
    await open();
    fill(withMa37({ creditDays: "30.5" }));
    expect(issueOf("creditDays")).toBe("请输入整数，最多 20 个字符。");
    expect(explain().title).toBe("先修正“信用期（天）”。");
  });
});

describe("FAMA-81 short-term-financing field reasons", () => {
  it("an empty page asks for every input, names 现金折扣率 and shows no result", async () => {
    await open();
    for (const name of fields) expect(input(name).value).toBe("");
    expect(invalidMarks()).toHaveLength(0);
    expectNoResult(missingReason("discountRate"));
    expect(explain().title).toBe("还缺“现金折扣率（%）”，填完全部输入即显示结果。");
  });

  it("names the first empty field in Tab order, then the next as each is filled", async () => {
    await open();
    for (const name of fields) {
      expectNoResult(missingReason(name));
      type(input(name), ma37Inputs[name]);
    }
    expect(comparison()).toEqual(sampleComparison);
    expect(explain().title).toBe("");
    expect(blockedNote()).toBe(zh["stf.privacy"]);
  });

  it.each([
    ["an empty field before it", { discountRate: "", loanRate: "100.01" }, "loanRate"],
    [
      "a later marked field",
      { discountRate: "", discountDays: "366", compensatingBalance: "20%" },
      "discountDays",
    ],
  ] as const)("names the first marked field despite %s", async (_case, change, field) => {
    await open();
    fill(withMa37(change));
    expectNoResult(fixReason(field));
  });

  it("names the English label in English, in curly quotes", async () => {
    await open("", [], en);
    expect(explain(en).title).toBe(
      "\u201CCash discount (%)\u201D is missing; fill in every input to see the result.",
    );
    fill(withMa37({ loanRate: "12%" }));
    expect(explain(en).title).toBe("Fix \u201CNominal loan rate (% a year)\u201D first.");
  });
});
