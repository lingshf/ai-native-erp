// FAMA-76 (D1310): the product-pricing page's field rules — n1–n3 marked under their fields with no
// stale result, TP at 20/21 characters and trimmed before it is measured, m1 30.0 and 030 and Q
// 010000 read as the sample's (a′), and the reason naming the first empty or marked field in Tab
// order (D1280 ②, as FA-36), in Chinese and English. Split from product-pricing.test.tsx (task
// book: new files ≤ 250 lines).
import {
  type ProductPricingField,
  productPricingFieldRange,
  productPricingFields,
  productPricingFieldWhole,
} from "@erp/core/contracts/product-pricing";
import { ma33FieldErrors, ma33Inputs, withMa33 } from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { decimalText } from "../src/management/page-text.ts";
import { productPricingEn as en } from "../src/product-pricing/product-pricing-labels-en.ts";
import { productPricingZh as zh } from "../src/product-pricing/product-pricing-labels.ts";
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
  pricing,
  samplePricing,
  type,
} from "./product-pricing-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const fields = productPricingFields;
const invalidMarks = () => document.querySelectorAll("[aria-invalid='true']");

/** What the page says for an issue's field and code; `required` is never marked. */
function issueWords(issue: string) {
  const [field, code] = issue.split(" ") as [ProductPricingField, string];
  if (code === "invalid")
    return zh[productPricingFieldWhole(field) ? "pp.issue.invalidWhole" : "pp.issue.invalid"];
  const [min, max] = productPricingFieldRange(field);
  return zh["pp.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));
}

const caseNames = [
  "n1 (DM empty)",
  "n1 (tm empty)",
  "n2 (DM 0)",
  "n2 (DL 1000000)",
  "n2 (FOH 1000000000)",
  "n2 (Q 0)",
  "n2 (Q 10000000)",
  "n2 (m1 500.01)",
  "n2 (m2 1000.01)",
  "n2 (TP 0)",
  "n2 (tm 100)",
  "n3 (DM 60.001)",
  "n3 (m1 30%)",
  "n3 (Q 10000.0)",
  "n3 (DL −0)",
  "n3 (TP 21 characters)",
  "n3 (several at once)",
];

describe("FAMA-76 product-pricing field rules", () => {
  it("names every n1–n3 case", () => {
    expect(caseNames).toHaveLength(ma33FieldErrors.length);
  });

  it.each(ma33FieldErrors.map((errors, at) => [caseNames[at], errors] as const))(
    "%s: every issue is marked under its field at once; no result",
    async (_n, errors) => {
      await open();
      fill(errors.inputs);
      const marked = errors.issues.filter((issue) => !issue.endsWith(" required"));
      for (const issue of marked) {
        const [name] = issue.split(" ") as [ProductPricingField];
        expect(issueOf(name), issue).toBe(issueWords(issue));
        expect(input(name).getAttribute("aria-invalid")).toBe("true");
      }
      expect(invalidMarks()).toHaveLength(marked.length);
      // D1280 ②: a marked field is named before any empty one.
      const first = (marked[0] ?? errors.issues[0])?.split(" ")[0] as ProductPricingField;
      expectNoResult(marked.length > 0 ? fixReason(first) : missingReason(first));
    },
  );

  it("TP of exactly 20 characters is valid, even with spaces around it; 21 are invalid", async () => {
    await open();
    fill(withMa33({ targetPrice: "175.00".padStart(20, "0") }));
    expect(invalidMarks()).toHaveLength(0);
    expect(pricing()).toEqual(samplePricing);
    fill(withMa33({ targetPrice: `  ${"175.00".padStart(20, "0")}  ` }));
    expect(invalidMarks()).toHaveLength(0);
    expect(pricing()).toEqual(samplePricing);
    fill(withMa33({ targetPrice: "175.00".padStart(21, "0") }));
    expect(issueOf("targetPrice")).toBe(zh["pp.issue.invalid"]);
    expectNoResult(fixReason("targetPrice"));
  });

  it.each([
    ["m1 30.0", { fullCostMarkup: "30.0" }],
    ["m1 030", { fullCostMarkup: "030" }],
    ["Q 010000", { quantity: "010000" }],
  ] as const)("%s is the sample's (a′)", async (_case, change) => {
    await open();
    fill(withMa33(change));
    expect(invalidMarks()).toHaveLength(0);
    expect(pricing()).toEqual(samplePricing);
  });

  it("Q 10000.0 asks for a whole number", async () => {
    await open();
    fill(withMa33({ quantity: "10000.0" }));
    expect(issueOf("quantity")).toBe("请输入整数，最多 20 个字符。");
  });
});

describe("FAMA-76 product-pricing field reasons", () => {
  it("an empty page asks for every input, names 单位直接材料 and shows no result", async () => {
    await open();
    for (const name of fields) expect(input(name).value).toBe("");
    expect(invalidMarks()).toHaveLength(0);
    expectNoResult(missingReason("directMaterials"));
    expect(explain().title).toBe("还缺“单位直接材料”，填完全部输入即显示结果。");
  });

  it("names the first empty field in Tab order, then the next as each is filled", async () => {
    await open();
    for (const name of fields) {
      expectNoResult(missingReason(name));
      type(input(name), ma33Inputs[name]);
    }
    expect(pricing()).toEqual(samplePricing);
    expect(explain().title).toBe("");
    expect(blockedNote()).toBe(zh["pp.privacy"]);
  });

  it.each([
    ["an empty field before it", { directMaterials: "", targetMargin: "100" }, "targetMargin"],
    [
      "a later marked field",
      { directMaterials: "", directLabour: "-0", targetPrice: "0" },
      "directLabour",
    ],
  ] as const)("names the first marked field despite %s", async (_case, change, field) => {
    await open();
    fill(withMa33(change));
    expectNoResult(fixReason(field));
  });

  it("names the English label in English, in curly quotes", async () => {
    await open("", [], en);
    expect(explain(en).title).toBe(
      "\u201CUnit direct materials\u201D is missing; fill in every input to see the result.",
    );
    fill(withMa33({ fullCostMarkup: "30%" }));
    expect(explain(en).title).toBe("Fix \u201CFull-cost markup (%)\u201D first.");
  });
});
