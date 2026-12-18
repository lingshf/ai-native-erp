// FAMA-71 (D1285): the bond-valuation page's field rules — n1–n3 marked under their fields with no
// stale result, face value at 20/21 characters, n 05 and r −0 (n2′), and the reason naming the
// first empty or marked field in Tab order (D1280 ②, as FA-36), in Chinese and English. Split from
// bond-valuation.test.tsx (task book: new files ≤ 250 lines).
import {
  type BondValuationField,
  bondValuationFieldRange,
  bondValuationFields,
} from "@erp/core/contracts/bond-valuation";
import { ma30Contrasts, ma30FieldErrors, ma30Inputs, withMa30 } from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { bondValuationEn as en } from "../src/bond-valuation/bond-valuation-labels-en.ts";
import { bondValuationZh as zh } from "../src/bond-valuation/bond-valuation-labels.ts";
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
  sampleValuation,
  type,
  valuation,
} from "./bond-valuation-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const fields = bondValuationFields;

/** What the page says for an issue's field and code; `required` is never marked. */
function issueWords(issue: string) {
  const [field, code] = issue.split(" ") as [BondValuationField, string];
  if (code === "invalid") return zh[field === "years" ? "bv.issue.years" : "bv.issue.invalid"];
  const [min, max] = bondValuationFieldRange(field);
  return zh["bv.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));
}

describe("FAMA-71 bond-valuation field rules", () => {
  const caseNames = [
    "n1 (M empty)",
    "n2 (M 0)",
    "n2 (M 1000000000)",
    "n2 (c 100.01)",
    "n2 (r −0.01)",
    "n2 (n 0)",
    "n2 (n 31)",
    "n2 (P 0)",
    "n3 (n 5.5)",
    "n3 (n 5.0)",
    "n3 (P 920.001)",
    "n3 (P 21 characters)",
  ];
  it.each(ma30FieldErrors.map((errors, at) => [caseNames[at], errors] as const))(
    "%s: every issue is marked under its field at once; no result",
    async (_n, errors) => {
      await open();
      fill(errors.inputs);
      const marked = errors.issues.filter((issue) => !issue.endsWith(" required"));
      for (const issue of marked) {
        const [name] = issue.split(" ") as [BondValuationField];
        expect(issueOf(name), issue).toBe(issueWords(issue));
        expect(input(name).getAttribute("aria-invalid")).toBe("true");
      }
      expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(marked.length);
      const first = errors.issues[0]?.split(" ")[0] as BondValuationField;
      expectNoResult(marked.length > 0 ? fixReason(first) : missingReason(first));
    },
  );

  it("face value of exactly 20 characters is valid; 21 are invalid", async () => {
    await open();
    fill(withMa30({ faceValue: `${"0".repeat(13)}1000.00` }));
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    expect(valuation()).toEqual(sampleValuation);
    fill(withMa30({ faceValue: `${"0".repeat(14)}1000.00` }));
    expect(issueOf("faceValue")).toBe(zh["bv.issue.invalid"]);
    expectNoResult(fixReason("faceValue"));
  });

  it("n 05 is the sample's 5 years; r −0 reads as 0 (n2′)", async () => {
    await open();
    fill(withMa30({ years: "05" }));
    expect(valuation()).toEqual(sampleValuation);
    fill({ ...ma30Contrasts.noDiscount.inputs, discountRate: "-0" });
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    expect(valuation()[3]?.[1]).toBe("1,400.00");
  });

  it("an empty page asks for every input, names 面值 and shows no result", async () => {
    await open();
    for (const name of fields) expect(input(name).value).toBe("");
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    expectNoResult(missingReason("faceValue"));
    expect(explain().title).toBe("还缺“面值”，填完全部输入即显示结果。");
  });

  it("names the first empty field in Tab order, then the next as each is filled", async () => {
    await open();
    for (const name of fields) {
      expectNoResult(missingReason(name));
      type(input(name), ma30Inputs[name]);
    }
    expect(valuation()).toEqual(sampleValuation);
    expect(explain().title).toBe("");
    expect(blockedNote()).toBe(zh["bv.privacy"]);
  });

  it.each([
    ["an empty field before it", { faceValue: "", years: "5.5" }, "years"],
    ["a later marked field", { faceValue: "", couponRate: "100.01", years: "5.5" }, "couponRate"],
  ] as const)("names the first marked field despite %s", async (_case, change, field) => {
    await open();
    fill(withMa30(change));
    expectNoResult(fixReason(field));
  });

  it("names the English label in English, in curly quotes", async () => {
    await open("", [], en);
    expect(explain(en).title).toBe(
      "\u201CFace value\u201D is missing; fill in every input to see the result.",
    );
    fill(withMa30({ years: "5.5" }));
    expect(explain(en).title).toBe("Fix \u201CTerm (years)\u201D first.");
  });
});
