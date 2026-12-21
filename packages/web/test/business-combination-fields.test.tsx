// FAMA-79 (D1315): the business-combination page's field rules — n1–n4 and the other number
// errors marked under their fields with no stale result, C at 20/21 characters and trimmed before
// it is measured, B, V and K at 0, p 80.0 and 080 (a′), and the reason naming the first empty or
// marked field in Tab order (D1280 ②, as FA-36), in Chinese and English. The type's own errors
// (empty or another value) cannot be chosen in the select; the schema tests cover them. Split from
// business-combination.test.tsx (task book: new files ≤ 250 lines).
import {
  type BusinessCombinationNumberField,
  businessCombinationFieldRange,
  businessCombinationNumberFields,
} from "@erp/core/contracts/business-combination";
import { fa39FieldErrors, fa39Inputs, withFa39 } from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { businessCombinationEn as en } from "../src/business-combination/business-combination-labels-en.ts";
import { businessCombinationZh as zh } from "../src/business-combination/business-combination-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import {
  blockedNote,
  cost,
  expectNoResult,
  explain,
  fill,
  fixReason,
  input,
  issueOf,
  missingReason,
  open,
  percentFair,
  sampleCost,
  type,
} from "./business-combination-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const invalidMarks = () => document.querySelectorAll("[aria-invalid='true']");
/** The field errors a student can make: every one but the type's. */
const numberErrors = fa39FieldErrors.filter(
  ({ issues }) => !issues.some((issue) => issue.startsWith("controlType ")),
);

/** What the page says for an issue's field and code; `required` is never marked. */
function issueWords(issue: string) {
  const [field, code] = issue.split(" ") as [BusinessCombinationNumberField, string];
  if (code === "invalid") return zh["bcm.issue.invalid"];
  const [min, max] = businessCombinationFieldRange(field);
  return zh["bcm.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));
}

describe("FAMA-79 business-combination field rules", () => {
  it.each(numberErrors.map((errors) => [errors.issues.join(", "), errors] as const))(
    "%s: every issue is marked under its field at once; no result",
    async (_n, errors) => {
      await open();
      fill(errors.inputs);
      const marked = errors.issues.filter((issue) => !issue.endsWith(" required"));
      for (const issue of marked) {
        const [name] = issue.split(" ") as [BusinessCombinationNumberField];
        expect(issueOf(name), issue).toBe(issueWords(issue));
        expect(input(name).getAttribute("aria-invalid")).toBe("true");
      }
      expect(invalidMarks()).toHaveLength(marked.length);
      const first = (marked[0] ?? errors.issues[0])?.split(
        " ",
      )[0] as BusinessCombinationNumberField;
      expectNoResult(marked.length > 0 ? fixReason(first) : missingReason(first));
    },
  );

  it("C of exactly 20 characters is valid, even with spaces around it; 21 are invalid", async () => {
    await open();
    fill(withFa39({ consideration: `${"0".repeat(10)}9000000.00` }));
    expect(invalidMarks()).toHaveLength(0);
    expect(cost()).toEqual(sampleCost);
    fill(withFa39({ consideration: `  ${"0".repeat(10)}9000000.00  ` }));
    expect(invalidMarks()).toHaveLength(0);
    expect(cost()).toEqual(sampleCost);
    fill(withFa39({ consideration: `${"0".repeat(11)}9000000.00` }));
    expect(issueOf("consideration")).toBe(zh["bcm.issue.invalid"]);
    expectNoResult(fixReason("consideration"));
  });

  it.each([
    ["p 80.0", { sharePercent: "80.0" }],
    ["p 080", { sharePercent: "080" }],
    ["C 9000000", { consideration: "9000000" }],
  ] as const)("%s is the sample's value (a′)", async (_case, change) => {
    await open();
    fill(withFa39(change));
    expect(invalidMarks()).toHaveLength(0);
    expect(cost()).toEqual(sampleCost);
  });

  it.each([
    ["B 0", { bookNetAssets: "0" }],
    ["V 0", { fairNetAssets: "0" }],
    ["K 0", { sharePremium: "0" }],
    ["p 50.01", { sharePercent: "50.01" }],
    ["p 100", { sharePercent: "100" }],
  ] as const)("%s is in range", async (_case, change) => {
    await open();
    fill(withFa39(change));
    expect(invalidMarks()).toHaveLength(0);
    expect(cost()).toHaveLength(5);
  });
});

describe("FAMA-79 business-combination field reasons", () => {
  it("an empty page asks for every number, names 支付的对价 and shows no result", async () => {
    await open();
    for (const name of businessCombinationNumberFields) expect(input(name).value).toBe("");
    expect(invalidMarks()).toHaveLength(0);
    expectNoResult(missingReason("consideration"));
    expect(explain().title).toBe("还缺“支付的对价（银行存款）”，填完全部输入即显示结果。");
  });

  it("names the first empty field in Tab order, then the next as each is filled", async () => {
    await open();
    for (const name of businessCombinationNumberFields) {
      expectNoResult(missingReason(name));
      type(input(name), fa39Inputs[name]);
    }
    expect(cost()).toEqual(sampleCost);
    expect(explain().title).toBe("");
    expect(blockedNote()).toBe(zh["bcm.privacy"]);
  });

  it.each([
    ["an empty field before it", { consideration: "", bookNetAssets: "-0" }, "bookNetAssets"],
    [
      "a later marked field",
      { consideration: "", sharePercent: "50", sharePremium: "1e3" },
      "sharePercent",
    ],
  ] as const)("names the first marked field despite %s", async (_case, change, field) => {
    await open();
    fill(withFa39(change));
    expectNoResult(fixReason(field));
  });

  it("names V when it is cleared (n4) or 10% (n3)", async () => {
    await open();
    fill(withFa39({ fairNetAssets: "" }));
    expectNoResult("还缺“可辨认净资产公允价值”，填完全部输入即显示结果。");
    percentFair();
    expectNoResult("先修正“可辨认净资产公允价值”。");
  });

  it("names the English label in English, in curly quotes", async () => {
    await open("", [], en);
    expect(explain(en).title).toBe(
      "\u201CConsideration paid in cash\u201D is missing; fill in every input to see the result.",
    );
    fill(withFa39({ fairNetAssets: "10%" }));
    expect(explain(en).title).toBe("Fix \u201CIdentifiable net assets at fair value\u201D first.");
  });
});
