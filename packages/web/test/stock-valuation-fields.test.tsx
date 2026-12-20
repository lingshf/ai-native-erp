// FAMA-72 (D1290): the stock-valuation page's field rules — n1–n3 marked under their fields with no
// stale result, the price at 20/21 characters, g 5.0, 05 and −0 (n2′), and the reason naming the
// first empty or marked field in Tab order (D1280 ②, as FA-36), in Chinese and English. Split from
// stock-valuation.test.tsx (task book: new files ≤ 250 lines).
import {
  type StockValuationField,
  stockValuationFieldRange,
  stockValuationFields,
} from "@erp/core/contracts/stock-valuation";
import { ma31Contrasts, ma31FieldErrors, ma31Inputs, withMa31 } from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { decimalText } from "../src/management/page-text.ts";
import { stockValuationEn as en } from "../src/stock-valuation/stock-valuation-labels-en.ts";
import { stockValuationZh as zh } from "../src/stock-valuation/stock-valuation-labels.ts";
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
  sampleValuation,
  type,
  valuation,
} from "./stock-valuation-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const fields = stockValuationFields;

/** What the page says for an issue's field and code; `required` is never marked. */
function issueWords(issue: string) {
  const [field, code] = issue.split(" ") as [StockValuationField, string];
  if (code === "invalid") return zh["sv.issue.invalid"];
  const [min, max] = stockValuationFieldRange(field);
  return zh["sv.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));
}

const caseNames = [
  "n1 (D0 empty)",
  "n2 (D0 0)",
  "n2 (D0 1000000)",
  "n2 (g −0.01)",
  "n2 (g 50.01)",
  "n2 (rs 0)",
  "n2 (rs 100.01)",
  "n2 (P 0)",
  "n3 (D0 2.001)",
  "n3 (g 5%)",
  "n3 (P 21 characters)",
];

describe("FAMA-72 stock-valuation field rules", () => {
  it.each(ma31FieldErrors.map((errors, at) => [caseNames[at], errors] as const))(
    "%s: every issue is marked under its field at once; no result",
    async (_n, errors) => {
      await open();
      fill(errors.inputs);
      const marked = errors.issues.filter((issue) => !issue.endsWith(" required"));
      for (const issue of marked) {
        const [name] = issue.split(" ") as [StockValuationField];
        expect(issueOf(name), issue).toBe(issueWords(issue));
        expect(input(name).getAttribute("aria-invalid")).toBe("true");
      }
      expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(marked.length);
      const first = errors.issues[0]?.split(" ")[0] as StockValuationField;
      expectNoResult(marked.length > 0 ? fixReason(first) : missingReason(first));
    },
  );

  it("a price of exactly 20 characters is valid; 21 are invalid", async () => {
    await open();
    fill(withMa31({ price: `${"0".repeat(15)}40.00` }));
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    expect(valuation()).toEqual(sampleValuation);
    fill(withMa31({ price: `${"0".repeat(16)}40.00` }));
    expect(issueOf("price")).toBe(zh["sv.issue.invalid"]);
    expectNoResult(fixReason("price"));
  });

  it.each(["5.0", "05"])("g %s is the sample's 5% (a′)", async (growthRate) => {
    await open();
    fill(withMa31({ growthRate }));
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    expect(valuation()).toEqual(sampleValuation);
  });

  it("g −0 reads as 0: the zero-growth figures of case a (n2′)", async () => {
    await open();
    fill(ma31Contrasts.negativeZero.inputs);
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    expect(valuation()).toEqual(rowsOf(zh, ["2.00", "20.00", "40.00", "−20.00"]));
  });

  it("an empty page asks for every input, names 最近一期每股股利 and shows no result", async () => {
    await open();
    for (const name of fields) expect(input(name).value).toBe("");
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    expectNoResult(missingReason("dividend"));
    expect(explain().title).toBe("还缺“最近一期每股股利”，填完全部输入即显示结果。");
  });

  it("names the first empty field in Tab order, then the next as each is filled", async () => {
    await open();
    for (const name of fields) {
      expectNoResult(missingReason(name));
      type(input(name), ma31Inputs[name]);
    }
    expect(valuation()).toEqual(sampleValuation);
    expect(explain().title).toBe("");
    expect(blockedNote()).toBe(zh["sv.privacy"]);
  });

  it.each([
    ["an empty field before it", { dividend: "", requiredReturn: "100.01" }, "requiredReturn"],
    ["a later marked field", { dividend: "", growthRate: "5%", price: "0" }, "growthRate"],
  ] as const)("names the first marked field despite %s", async (_case, change, field) => {
    await open();
    fill(withMa31(change));
    expectNoResult(fixReason(field));
  });

  it("names the English label in English, in curly quotes", async () => {
    await open("", [], en);
    expect(explain(en).title).toBe(
      "\u201CLatest dividend per share\u201D is missing; fill in every input to see the result.",
    );
    fill(withMa31({ growthRate: "5%" }));
    expect(explain(en).title).toBe("Fix \u201CDividend growth rate (%)\u201D first.");
  });
});
