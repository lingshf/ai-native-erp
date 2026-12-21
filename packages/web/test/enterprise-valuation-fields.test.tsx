// FAMA-73 (D1299): the enterprise-valuation page's field rules — n1–n3 and n4′ marked under their
// fields with no stale result, ND at 20/21 characters and trimmed before it is measured, n2′ (the
// signed bounds, F2 0 and g −0), w 10.0 and 010 (a′), and the reason naming the first empty or
// marked field in Tab order (D1280 ②, as FA-36), in Chinese and English. Split from
// enterprise-valuation.test.tsx (task book: new files ≤ 250 lines).
import {
  type EnterpriseValuationField,
  enterpriseValuationFieldRange,
  enterpriseValuationFields,
} from "@erp/core/contracts/enterprise-valuation";
import { ma32Contrasts, ma32FieldErrors, ma32Inputs, withMa32 } from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { enterpriseValuationEn as en } from "../src/enterprise-valuation/enterprise-valuation-labels-en.ts";
import { enterpriseValuationZh as zh } from "../src/enterprise-valuation/enterprise-valuation-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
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
  rowsOf,
  rules,
  sampleValuation,
  type,
  valuation,
} from "./enterprise-valuation-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const fields = enterpriseValuationFields;
const invalidMarks = () => document.querySelectorAll("[aria-invalid='true']");

/** What the page says for an issue's field and code; `required` is never marked. */
function issueWords(issue: string) {
  const [field, code] = issue.split(" ") as [EnterpriseValuationField, string];
  if (code === "invalid") return zh["ev.issue.invalid"];
  const [min, max] = enterpriseValuationFieldRange(field);
  return zh["ev.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));
}

const caseNames = [
  "n1 (F1 empty)",
  "n1 (ND empty)",
  "n2 (F1 −1000000)",
  "n2 (F3 0)",
  "n2 (F3 −1)",
  "n2 (F3 1000000)",
  "n2 (w 0)",
  "n2 (w 100.01)",
  "n2 (g −0.01)",
  "n2 (g 50.01)",
  "n2 (ND 1000000000)",
  "n3 (F1 600.001)",
  "n3 (w 10%)",
  "n3 (F1 --1)",
  "n3 (ND 21 characters)",
  "n4′ (g 12, ND empty)",
];

describe("FAMA-73 enterprise-valuation field rules", () => {
  it.each(ma32FieldErrors.map((errors, at) => [caseNames[at], errors] as const))(
    "%s: every issue is marked under its field at once; no result",
    async (_n, errors) => {
      await open();
      fill(errors.inputs);
      const marked = errors.issues.filter((issue) => !issue.endsWith(" required"));
      for (const issue of marked) {
        const [name] = issue.split(" ") as [EnterpriseValuationField];
        expect(issueOf(name), issue).toBe(issueWords(issue));
        expect(input(name).getAttribute("aria-invalid")).toBe("true");
      }
      expect(invalidMarks()).toHaveLength(marked.length);
      // n4′: with a field problem the whole-set rule is not judged.
      expect(rules()).toEqual([]);
      const first = errors.issues[0]?.split(" ")[0] as EnterpriseValuationField;
      expectNoResult(marked.length > 0 ? fixReason(first) : missingReason(first));
    },
  );

  it("ND of exactly 20 characters is valid, even with spaces around it; 21 are invalid", async () => {
    await open();
    fill(withMa32({ netDebt: `${"0".repeat(13)}3000.00` }));
    expect(invalidMarks()).toHaveLength(0);
    expect(valuation()).toEqual(sampleValuation);
    fill(withMa32({ netDebt: `  ${"0".repeat(13)}3000.00  ` }));
    expect(invalidMarks()).toHaveLength(0);
    expect(valuation()).toEqual(sampleValuation);
    fill(withMa32({ netDebt: `${"0".repeat(14)}3000.00` }));
    expect(issueOf("netDebt")).toBe(zh["ev.issue.invalid"]);
    expectNoResult(fixReason("netDebt"));
  });

  it.each(["10.0", "010"])("w %s is the sample's 10% (a′)", async (wacc) => {
    await open();
    fill(withMa32({ wacc }));
    expect(invalidMarks()).toHaveLength(0);
    expect(valuation()).toEqual(sampleValuation);
  });

  it.each([
    ["F1 −999999.99", { fcf1: "-999999.99" }],
    ["F2 0", { fcf2: "0" }],
    ["ND −999999999.99", { netDebt: "-999999999.99" }],
  ] as const)("%s is in range (n2′)", async (_case, change) => {
    await open();
    fill(withMa32(change));
    expect(invalidMarks()).toHaveLength(0);
    expect(valuation()).toHaveLength(9);
  });

  it("g −0 reads as 0: the zero-growth figures (n2′)", async () => {
    await open();
    fill(ma32Contrasts.negativeZero.inputs);
    expect(invalidMarks()).toHaveLength(0);
    expect(valuation()).toEqual(
      rowsOf(zh, [
        "545.45",
        "578.51",
        "601.05",
        "1,725.01",
        "8,000.00",
        "6,010.52",
        "7,735.53",
        "3,000.00",
        "4,735.53",
      ]),
    );
  });
});

describe("FAMA-73 enterprise-valuation field reasons", () => {
  it("an empty page asks for every input, names 第 1 年实体现金流量 and shows no result", async () => {
    await open();
    for (const name of fields) expect(input(name).value).toBe("");
    expect(invalidMarks()).toHaveLength(0);
    expectNoResult(missingReason("fcf1"));
    expect(explain().title).toBe("还缺“第 1 年实体现金流量”，填完全部输入即显示结果。");
  });

  it("names the first empty field in Tab order, then the next as each is filled", async () => {
    await open();
    for (const name of fields) {
      expectNoResult(missingReason(name));
      type(input(name), ma32Inputs[name]);
    }
    expect(valuation()).toEqual(sampleValuation);
    expect(explain().title).toBe("");
    expect(blockedNote()).toBe(zh["ev.privacy"]);
  });

  it.each([
    ["an empty field before it", { fcf1: "", wacc: "100.01" }, "wacc"],
    ["a later marked field", { fcf1: "", fcf2: "600.001", netDebt: "1000000000" }, "fcf2"],
  ] as const)("names the first marked field despite %s", async (_case, change, field) => {
    await open();
    fill(withMa32(change));
    expectNoResult(fixReason(field));
  });

  it("names the English label in English, in curly quotes", async () => {
    await open("", [], en);
    expect(explain(en).title).toBe(
      "\u201CFree cash flow, year 1\u201D is missing; fill in every input to see the result.",
    );
    fill(withMa32({ wacc: "10%" }));
    expect(explain(en).title).toBe("Fix \u201CWeighted average cost of capital (%)\u201D first.");
  });
});
