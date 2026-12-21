// FAMA-80 (D1316): the sustainable-growth page's field rules — n1–n4 and the rest marked under
// their fields with no stale result, b at 20/21 characters and trimmed before it is measured, gp
// 12.0 and 012 and b 040 read as the sample's (a′), and the reason naming the first empty or
// marked field in Tab order (D1280 ②, as FA-36), in Chinese and English. Split from
// sustainable-growth.test.tsx (task book: new files ≤ 250 lines).
import {
  type SustainableGrowthField,
  sustainableGrowthFieldRange,
  sustainableGrowthFields,
} from "@erp/core/contracts/sustainable-growth";
import { ma36FieldErrors, ma36Inputs, withMa36 } from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { decimalText } from "../src/management/page-text.ts";
import { sustainableGrowthEn as en } from "../src/sustainable-growth/sustainable-growth-labels-en.ts";
import { sustainableGrowthZh as zh } from "../src/sustainable-growth/sustainable-growth-labels.ts";
import {
  blockedNote,
  expectNoResult,
  explain,
  fill,
  fixReason,
  growth,
  input,
  issueOf,
  missingReason,
  open,
  rules,
  sampleGrowth,
  type,
} from "./sustainable-growth-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const fields = sustainableGrowthFields;
const invalidMarks = () => document.querySelectorAll("[aria-invalid='true']");

/** What the page says for an issue's field and code; `required` is never marked. */
function issueWords(issue: string) {
  const [field, code] = issue.split(" ") as [SustainableGrowthField, string];
  if (code === "invalid") return zh["sg.issue.invalid"];
  const [min, max] = sustainableGrowthFieldRange(field);
  return zh["sg.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));
}

const caseNames = [
  "n1 (EM 0.99)",
  "n2 (PM 0)",
  "n3 (b 40%)",
  "n4 (b empty)",
  "AT 0",
  "AT 100.01",
  "PM 100.01",
  "b 100.01",
  "gp 100.01",
  "gp 12.001",
  "gp −0",
  "b 21 characters",
  "f with gp empty",
  "several at once",
];

describe("FAMA-80 sustainable-growth field rules", () => {
  it("names every field-error case", () => {
    expect(caseNames).toHaveLength(ma36FieldErrors.length);
  });

  it.each(ma36FieldErrors.map((errors, at) => [caseNames[at], errors] as const))(
    "%s: every issue is marked under its field at once; no result and no rule",
    async (_n, errors) => {
      await open();
      fill(errors.inputs);
      const marked = errors.issues.filter((issue) => !issue.endsWith(" required"));
      for (const issue of marked) {
        const [name] = issue.split(" ") as [SustainableGrowthField];
        expect(issueOf(name), issue).toBe(issueWords(issue));
        expect(input(name).getAttribute("aria-invalid")).toBe("true");
      }
      expect(invalidMarks()).toHaveLength(marked.length);
      // f with gp empty: with a field problem the whole-set rule is not judged.
      expect(rules()).toEqual([]);
      // D1280 ②: a marked field is named before any empty one.
      const first = (marked[0] ?? errors.issues[0])?.split(" ")[0] as SustainableGrowthField;
      expectNoResult(marked.length > 0 ? fixReason(first) : missingReason(first));
    },
  );

  it("b of exactly 20 characters is valid, even with spaces around it; 21 are invalid", async () => {
    await open();
    fill(withMa36({ retentionRatio: "40.00".padStart(20, "0") }));
    expect(invalidMarks()).toHaveLength(0);
    expect(growth()).toEqual(sampleGrowth);
    fill(withMa36({ retentionRatio: `  ${"40.00".padStart(20, "0")}  ` }));
    expect(invalidMarks()).toHaveLength(0);
    expect(growth()).toEqual(sampleGrowth);
    fill(withMa36({ retentionRatio: "40.00".padStart(21, "0") }));
    expect(issueOf("retentionRatio")).toBe(zh["sg.issue.invalid"]);
    expectNoResult(fixReason("retentionRatio"));
  });

  it.each([
    ["gp 12.0", { plannedGrowth: "12.0" }],
    ["gp 012", { plannedGrowth: "012" }],
    ["b 040", { retentionRatio: "040" }],
  ] as const)("%s is the sample's (a′)", async (_case, change) => {
    await open();
    fill(withMa36(change));
    expect(invalidMarks()).toHaveLength(0);
    expect(growth()).toEqual(sampleGrowth);
  });

  it("b 40% asks for a number with at most two places (n3)", async () => {
    await open();
    fill(withMa36({ retentionRatio: "40%" }));
    expect(issueOf("retentionRatio")).toBe("请输入数字，最多 2 位小数、20 个字符。");
    expect(explain().title).toBe("先修正“利润留存率（%）”。");
  });
});

describe("FAMA-80 sustainable-growth field reasons", () => {
  it("an empty page asks for every input, names 销售净利率 and shows no result", async () => {
    await open();
    for (const name of fields) expect(input(name).value).toBe("");
    expect(invalidMarks()).toHaveLength(0);
    expectNoResult(missingReason("profitMargin"));
    expect(explain().title).toBe("还缺“销售净利率（%）”，填完全部输入即显示结果。");
  });

  it("names the first empty field in Tab order, then the next as each is filled", async () => {
    await open();
    for (const name of fields) {
      expectNoResult(missingReason(name));
      type(input(name), ma36Inputs[name]);
    }
    expect(growth()).toEqual(sampleGrowth);
    expect(explain().title).toBe("");
    expect(blockedNote()).toBe(zh["sg.privacy"]);
  });

  it.each([
    ["an empty field before it", { profitMargin: "", plannedGrowth: "100.01" }, "plannedGrowth"],
    [
      "a later marked field",
      { profitMargin: "", assetTurnover: "0", retentionRatio: "40%" },
      "assetTurnover",
    ],
  ] as const)("names the first marked field despite %s", async (_case, change, field) => {
    await open();
    fill(withMa36(change));
    expectNoResult(fixReason(field));
  });

  it("names the English label in English, in curly quotes", async () => {
    await open("", [], en);
    expect(explain(en).title).toBe(
      "\u201CNet profit margin (%)\u201D is missing; fill in every input to see the result.",
    );
    fill(withMa36({ retentionRatio: "40%" }));
    expect(explain(en).title).toBe("Fix \u201CRetention ratio (%)\u201D first.");
  });
});
