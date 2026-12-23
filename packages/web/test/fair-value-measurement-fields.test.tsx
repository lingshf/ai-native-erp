// FAMA-82 (D1321): the fair-value-measurement page's field rules — n1–n4 and the other amount
// errors marked under their fields with no result and no whole-set rule, PA at 20/21 characters
// and trimmed before it is measured, costs at 0 and prices at 0.01, PA 26.0 and 026 (a′), and
// the reason naming the first empty or marked field in Tab order (D1280 ②, as FA-39), in Chinese
// and English. The principal market's own errors (empty or another value) cannot be chosen in the
// select; the schema tests cover them.
import {
  type FairValueMeasurementAmountField,
  fairValueMeasurementAmountFields,
  fairValueMeasurementFieldRange,
} from "@erp/core/contracts/fair-value-measurement";
import { fa40FieldErrors, fa40Inputs, withFa40 } from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fairValueMeasurementEn as en } from "../src/fair-value-measurement/fair-value-measurement-labels-en.ts";
import { fairValueMeasurementZh as zh } from "../src/fair-value-measurement/fair-value-measurement-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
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
} from "./fair-value-measurement-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const invalidMarks = () => document.querySelectorAll("[aria-invalid='true']");
/** The field errors a student can make: every one but the principal market's. */
const amountErrors = fa40FieldErrors.filter(
  ({ issues }) => !issues.some((issue) => issue.startsWith("principalMarket ")),
);

/** What the page says for an issue's field and code; `required` is never marked. */
function issueWords(issue: string) {
  const [field, code] = issue.split(" ") as [FairValueMeasurementAmountField, string];
  if (code === "invalid") return zh["fvm.issue.invalid"];
  const [min, max] = fairValueMeasurementFieldRange(field);
  return zh["fvm.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));
}

describe("FAMA-82 fair-value-measurement field rules", () => {
  it.each(amountErrors.map((errors) => [errors.issues.join(", "), errors] as const))(
    "%s: every issue is marked under its field at once; no result and no rule",
    async (_n, errors) => {
      await open();
      fill(errors.inputs);
      const marked = errors.issues.filter((issue) => !issue.endsWith(" required"));
      for (const issue of marked) {
        const [name] = issue.split(" ") as [FairValueMeasurementAmountField];
        expect(issueOf(name), issue).toBe(issueWords(issue));
        expect(input(name).getAttribute("aria-invalid")).toBe("true");
      }
      expect(invalidMarks()).toHaveLength(marked.length);
      // TA 2 with PB empty: with a field problem the whole-set rule is not judged.
      expect(rules()).toEqual([]);
      const first = (marked[0] ?? errors.issues[0])?.split(
        " ",
      )[0] as FairValueMeasurementAmountField;
      expectNoResult(marked.length > 0 ? fixReason(first) : missingReason(first));
    },
  );

  it("PA of exactly 20 characters is valid, even with spaces around it; 21 are invalid", async () => {
    await open();
    fill(withFa40({ priceA: "26.00".padStart(20, "0") }));
    expect(invalidMarks()).toHaveLength(0);
    expect(comparison()).toEqual(sampleComparison);
    fill(withFa40({ priceA: `  ${"26.00".padStart(20, "0")}  ` }));
    expect(invalidMarks()).toHaveLength(0);
    expect(comparison()).toEqual(sampleComparison);
    fill(withFa40({ priceA: "26.00".padStart(21, "0") }));
    expect(issueOf("priceA")).toBe(zh["fvm.issue.invalid"]);
    expectNoResult(fixReason("priceA"));
  });

  it.each([
    ["PA 26.0", { priceA: "26.0" }],
    ["PA 026", { priceA: "026" }],
    ["PA 26", { priceA: "26" }],
  ] as const)("%s is the sample's value (a′)", async (_case, change) => {
    await open();
    fill(withFa40(change));
    expect(invalidMarks()).toHaveLength(0);
    expect(comparison()).toEqual(sampleComparison);
  });

  it.each([
    ["TA 0", { transactionCostA: "0" }],
    ["CA 0", { transportCostA: "0" }],
    ["TB 0", { transactionCostB: "0" }],
    ["CB 0", { transportCostB: "0" }],
    ["CA 22.99 (e′)", { transportCostA: "22.99" }],
  ] as const)("%s is in range", async (_case, change) => {
    await open();
    fill(withFa40(change));
    expect(invalidMarks()).toHaveLength(0);
    expect(comparison()).toHaveLength(5);
  });

  it("a price of 0.01 is in range: the field accepts it and only the whole-set rule speaks", async () => {
    await open();
    fill(withFa40({ priceB: "0.01" }));
    expect(invalidMarks()).toHaveLength(0);
    expect(rules()).toEqual([zh["fvm.rule.net_not_positive"]]);
  });
});

describe("FAMA-82 fair-value-measurement field reasons", () => {
  it("an empty page asks for every amount, names 市场 A 的价格 and shows no result", async () => {
    await open();
    for (const name of fairValueMeasurementAmountFields) expect(input(name).value).toBe("");
    expect(invalidMarks()).toHaveLength(0);
    expectNoResult(missingReason("priceA"));
    expect(explain().title).toBe("还缺“市场 A 的价格”，填完全部输入即显示结果。");
  });

  it("names the first empty field in Tab order, then the next as each is filled", async () => {
    await open();
    for (const name of fairValueMeasurementAmountFields) {
      expectNoResult(missingReason(name));
      type(input(name), fa40Inputs[name]);
    }
    expect(comparison()).toEqual(sampleComparison);
    expect(explain().title).toBe("");
    expect(blockedNote()).toBe(zh["fvm.privacy"]);
  });

  it.each([
    ["an empty field before it", { priceA: "", transportCostA: "-0" }, "transportCostA"],
    [
      "a later marked field",
      { priceA: "", transactionCostB: "1.005", transportCostB: "1e3" },
      "transactionCostB",
    ],
  ] as const)("names the first marked field despite %s", async (_case, change, field) => {
    await open();
    fill(withFa40(change));
    expectNoResult(fixReason(field));
  });

  it("names PB when it is cleared (n4) and CB when it is 2元 (n3)", async () => {
    await open();
    fill(withFa40({ priceB: "" }));
    expectNoResult("还缺“市场 B 的价格”，填完全部输入即显示结果。");
    fill(withFa40({ transportCostB: "2元" }));
    expectNoResult("先修正“运到市场 B 的运输费用”。");
  });

  it("names the English label in English, in curly quotes", async () => {
    await open("", [], en);
    expect(explain(en).title).toBe(
      "\u201CPrice in market A\u201D is missing; fill in every input to see the result.",
    );
    fill(withFa40({ transportCostB: "2元" }));
    expect(explain(en).title).toBe("Fix \u201CTransport costs to market B\u201D first.");
  });
});
