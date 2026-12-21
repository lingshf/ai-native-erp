// FAMA-78 (D1312): the option-valuation page's field rules — n1–n3 and x′ marked under their fields
// with no stale result, S0 at 20/21 characters and trimmed before it is measured, r 3.0 and 03 read
// as the sample's (a′), and the reason naming the first empty or marked field in Tab order (D1280
// ②, as FA-36), in Chinese and English. Split from option-valuation.test.tsx (task book: new
// files ≤ 250 lines).
import {
  type OptionValuationField,
  optionValuationFieldRange,
  optionValuationFields,
} from "@erp/core/contracts/option-valuation";
import { ma35FieldErrors, ma35Inputs, withMa35 } from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { decimalText } from "../src/management/page-text.ts";
import { optionValuationEn as en } from "../src/option-valuation/option-valuation-labels-en.ts";
import { optionValuationZh as zh } from "../src/option-valuation/option-valuation-labels.ts";
import {
  blockedNote,
  expectNoResult,
  explain,
  fill,
  fixReason,
  input,
  issueOf,
  missingReason,
  open,
  rules,
  sampleValuation,
  type,
  valuation,
} from "./option-valuation-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const fields = optionValuationFields;
const invalidMarks = () => document.querySelectorAll("[aria-invalid='true']");

/** What the page says for an issue's field and code; `required` is never marked. */
function issueWords(issue: string) {
  const [field, code] = issue.split(" ") as [OptionValuationField, string];
  if (code === "invalid") return zh["ov.issue.invalid"];
  const [min, max] = optionValuationFieldRange(field);
  return zh["ov.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));
}

const caseNames = [
  "S0 empty",
  "r empty",
  "S0 0",
  "S0 10000000",
  "n1 (u 0)",
  "u 1000.01",
  "n2 (d 100)",
  "K 0",
  "r 100.01",
  "S0 60.001",
  "n3 (K 62%)",
  "r −0",
  "S0 21 characters",
  "x′ (r 25, K empty)",
  "several at once",
];

describe("FAMA-78 option-valuation field rules", () => {
  it("names every field-error case", () => {
    expect(caseNames).toHaveLength(ma35FieldErrors.length);
  });

  it.each(ma35FieldErrors.map((errors, at) => [caseNames[at], errors] as const))(
    "%s: every issue is marked under its field at once; no result and no rule",
    async (_n, errors) => {
      await open();
      fill(errors.inputs);
      const marked = errors.issues.filter((issue) => !issue.endsWith(" required"));
      for (const issue of marked) {
        const [name] = issue.split(" ") as [OptionValuationField];
        expect(issueOf(name), issue).toBe(issueWords(issue));
        expect(input(name).getAttribute("aria-invalid")).toBe("true");
      }
      expect(invalidMarks()).toHaveLength(marked.length);
      // x′: with a field problem the whole-set rule is not judged.
      expect(rules()).toEqual([]);
      // D1280 ②: a marked field is named before any empty one.
      const first = (marked[0] ?? errors.issues[0])?.split(" ")[0] as OptionValuationField;
      expectNoResult(marked.length > 0 ? fixReason(first) : missingReason(first));
    },
  );

  it("S0 of exactly 20 characters is valid, even with spaces around it; 21 are invalid", async () => {
    await open();
    fill(withMa35({ stockPrice: "60.00".padStart(20, "0") }));
    expect(invalidMarks()).toHaveLength(0);
    expect(valuation()).toEqual(sampleValuation);
    fill(withMa35({ stockPrice: `  ${"60.00".padStart(20, "0")}  ` }));
    expect(invalidMarks()).toHaveLength(0);
    expect(valuation()).toEqual(sampleValuation);
    fill(withMa35({ stockPrice: "60.00".padStart(21, "0") }));
    expect(issueOf("stockPrice")).toBe(zh["ov.issue.invalid"]);
    expectNoResult(fixReason("stockPrice"));
  });

  it.each([
    ["r 3.0", { riskFreeRate: "3.0" }],
    ["r 03", { riskFreeRate: "03" }],
    ["S0 060", { stockPrice: "060" }],
  ] as const)("%s is the sample's (a′)", async (_case, change) => {
    await open();
    fill(withMa35(change));
    expect(invalidMarks()).toHaveLength(0);
    expect(valuation()).toEqual(sampleValuation);
  });

  it("K 62% asks for a number with at most two places (n3)", async () => {
    await open();
    fill(withMa35({ strikePrice: "62%" }));
    expect(issueOf("strikePrice")).toBe("请输入数字，最多 2 位小数、20 个字符。");
    expect(explain().title).toBe("先修正“执行价格”。");
  });
});

describe("FAMA-78 option-valuation field reasons", () => {
  it("an empty page asks for every input, names 股票现价 and shows no result", async () => {
    await open();
    for (const name of fields) expect(input(name).value).toBe("");
    expect(invalidMarks()).toHaveLength(0);
    expectNoResult(missingReason("stockPrice"));
    expect(explain().title).toBe("还缺“股票现价”，填完全部输入即显示结果。");
  });

  it("names the first empty field in Tab order, then the next as each is filled", async () => {
    await open();
    for (const name of fields) {
      expectNoResult(missingReason(name));
      type(input(name), ma35Inputs[name]);
    }
    expect(valuation()).toEqual(sampleValuation);
    expect(explain().title).toBe("");
    expect(blockedNote()).toBe(zh["ov.privacy"]);
  });

  it.each([
    ["an empty field before it", { stockPrice: "", riskFreeRate: "100.01" }, "riskFreeRate"],
    ["a later marked field", { stockPrice: "", upMove: "0", strikePrice: "62%" }, "upMove"],
  ] as const)("names the first marked field despite %s", async (_case, change, field) => {
    await open();
    fill(withMa35(change));
    expectNoResult(fixReason(field));
  });

  it("names the English label in English, in curly quotes", async () => {
    await open("", [], en);
    expect(explain(en).title).toBe(
      "\u201CCurrent stock price\u201D is missing; fill in every input to see the result.",
    );
    fill(withMa35({ strikePrice: "62%" }));
    expect(explain(en).title).toBe("Fix \u201CStrike price\u201D first.");
  });
});
