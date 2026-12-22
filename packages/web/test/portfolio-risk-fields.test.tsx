// FAMA-83 (D1322 ②): the portfolio-risk page's field rules — n1–n4, n2′ and the rest marked under
// their fields with no stale result, sB at 20/21 characters and trimmed before it is measured, ρ
// 0.2 and 00.20, ρ -0 and w 50 and 50.0 read as the sample's or as 0 (a′), the five percentages
// refusing "-0" while ρ takes it, the bounds legal and one past them out of range, and the reason
// naming the first empty or marked field in Tab order (D1280 ②, as FA-36), in Chinese and English.
import {
  type PortfolioRiskField,
  portfolioRiskFieldRange,
  portfolioRiskFields,
} from "@erp/core/contracts/portfolio-risk";
import { ma38Contrasts, ma38FieldErrors, ma38Inputs, withMa38 } from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { decimalText } from "../src/management/page-text.ts";
import { portfolioRiskEn as en } from "../src/portfolio-risk/portfolio-risk-labels-en.ts";
import { portfolioRiskZh as zh } from "../src/portfolio-risk/portfolio-risk-labels.ts";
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
  sampleTable,
  table,
  type,
  valuesOf,
} from "./portfolio-risk-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const fields = portfolioRiskFields;
const invalidMarks = () => document.querySelectorAll("[aria-invalid='true']");

/** What the page says for an issue's field and code; `required` is never marked. */
function issueWords(issue: string) {
  const [field, code] = issue.split(" ") as [PortfolioRiskField, string];
  if (code === "invalid") return zh["ptf.issue.invalid"];
  const [min, max] = portfolioRiskFieldRange(field);
  return zh["ptf.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));
}

const caseNames = [
  "n1 (ρ 1.01)",
  "n2 (ρ +0.5)",
  "n2′ (RA -0)",
  "n3 (w 50%)",
  "n4 (sB empty)",
  "ρ -1.01",
  "ρ --1",
  "ρ 0.201",
  "w 100.01",
  "sA 21 characters",
  "several at once",
];

describe("FAMA-83 portfolio-risk field rules", () => {
  it("names every field-error case", () => {
    expect(caseNames).toHaveLength(ma38FieldErrors.length);
  });

  it.each(ma38FieldErrors.map((errors, at) => [caseNames[at], errors] as const))(
    "%s: every issue is marked under its field at once; no result",
    async (_n, errors) => {
      await open();
      fill(errors.inputs);
      const marked = errors.issues.filter((issue) => !issue.endsWith(" required"));
      for (const issue of marked) {
        const [name] = issue.split(" ") as [PortfolioRiskField];
        expect(issueOf(name), issue).toBe(issueWords(issue));
        expect(input(name).getAttribute("aria-invalid")).toBe("true");
      }
      expect(invalidMarks()).toHaveLength(marked.length);
      // D1280 ②: a marked field is named before any empty one.
      const first = (marked[0] ?? errors.issues[0])?.split(" ")[0] as PortfolioRiskField;
      expectNoResult(marked.length > 0 ? fixReason(first) : missingReason(first));
    },
  );

  it("sB of exactly 20 characters is valid, even with spaces around it; 21 are invalid", async () => {
    await open();
    fill(withMa38({ stdDevB: "20.00".padStart(20, "0") }));
    expect(invalidMarks()).toHaveLength(0);
    expect(table()).toEqual(sampleTable);
    fill(withMa38({ stdDevB: `  ${"20.00".padStart(20, "0")}  ` }));
    expect(invalidMarks()).toHaveLength(0);
    expect(table()).toEqual(sampleTable);
    fill(withMa38({ stdDevB: "20.00".padStart(21, "0") }));
    expect(issueOf("stdDevB")).toBe(zh["ptf.issue.invalid"]);
    expectNoResult(fixReason("stdDevB"));
  });

  it.each([
    ["ρ 0.2", { correlation: "0.2" }],
    ["ρ 00.20", { correlation: "00.20" }],
    ["w 50", { weightA: "50" }],
    ["w 50.0", { weightA: "50.0" }],
  ] as const)("%s is the sample's (a′)", async (_case, change) => {
    await open();
    fill(withMa38(change));
    expect(invalidMarks()).toHaveLength(0);
    expect(table()).toEqual(sampleTable);
  });

  it("ρ -0 reads as 0, case c (a′)", async () => {
    await open();
    fill(withMa38({ correlation: "-0" }));
    expect(invalidMarks()).toHaveLength(0);
    expect(table().map((row) => row[1])).toEqual(valuesOf(ma38Contrasts.uncorrelated));
  });

  it.each(fields.filter((name) => name !== "correlation"))(
    "%s takes no sign: -0 is invalid",
    async (name) => {
      await open();
      fill(withMa38({ [name]: "-0" }));
      expect(issueOf(name)).toBe(zh["ptf.issue.invalid"]);
      expectNoResult(fixReason(name));
    },
  );

  it.each([
    ["w 0", { weightA: "0" }],
    ["w 100", { weightA: "100" }],
    ["ρ -1.00", { correlation: "-1.00" }],
    ["ρ 1.00", { correlation: "1.00" }],
  ] as const)("%s is a legal bound", async (_case, change) => {
    await open();
    fill(withMa38(change));
    expect(invalidMarks()).toHaveLength(0);
    expect(table()).toHaveLength(4);
  });

  it("w 50% asks for a number with at most two places (n3)", async () => {
    await open();
    fill(withMa38({ weightA: "50%" }));
    expect(issueOf("weightA")).toBe("请输入数字，最多 2 位小数、20 个字符。");
    expect(explain().title).toBe("先修正“投资于 A 的比例（%）”。");
  });

  it("ρ 1.01 states its signed range with a minus sign (n1)", async () => {
    await open();
    fill(withMa38({ correlation: "1.01" }));
    expect(issueOf("correlation")).toBe("须在 −1.00 到 1.00 之间。");
    expect(explain().title).toBe("先修正“相关系数”。");
    fill(withMa38({ weightA: "100.01" }));
    expect(issueOf("weightA")).toBe("须在 0.00 到 100.00 之间。");
  });
});

describe("FAMA-83 portfolio-risk field reasons", () => {
  it("an empty page asks for every input, names 证券 A 预期报酬率 and shows no result", async () => {
    await open();
    for (const name of fields) expect(input(name).value).toBe("");
    expect(invalidMarks()).toHaveLength(0);
    expectNoResult(missingReason("returnA"));
    expect(explain().title).toBe("还缺“证券 A 预期报酬率（%）”，填完全部输入即显示结果。");
  });

  it("names the first empty field in Tab order, then the next as each is filled", async () => {
    await open();
    for (const name of fields) {
      expectNoResult(missingReason(name));
      type(input(name), ma38Inputs[name]);
    }
    expect(table()).toEqual(sampleTable);
    expect(explain().title).toBe("");
    expect(blockedNote()).toBe(zh["ptf.privacy"]);
  });

  it.each([
    ["an empty field before it", { returnA: "", correlation: "1.01" }, "correlation"],
    ["a later marked field", { returnA: "", stdDevB: "-0", weightA: "50%" }, "stdDevB"],
  ] as const)("names the first marked field despite %s", async (_case, change, field) => {
    await open();
    fill(withMa38(change));
    expectNoResult(fixReason(field));
  });

  it("names the English label in English, in curly quotes", async () => {
    await open("", [], en);
    expect(explain(en).title).toBe(
      "\u201CExpected return of A (%)\u201D is missing; fill in every input to see the result.",
    );
    fill(withMa38({ weightA: "50%" }));
    expect(explain(en).title).toBe("Fix \u201CShare invested in A (%)\u201D first.");
    fill(withMa38({ correlation: "1.01" }));
    expect(input("correlation").nextElementSibling?.textContent).toBe(
      "Must be between −1.00 and 1.00.",
    );
  });
});
