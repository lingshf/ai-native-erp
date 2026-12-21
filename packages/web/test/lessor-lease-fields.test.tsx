// FAMA-75 (D1309): the lessor-lease page's field rules — n1–n3 and n4″ marked under their fields
// with no stale result, P at 20/21 characters and trimmed before it is measured, U and r at 0,
// r 6.0 and 06 and n 05 (a′), and the reason naming the first empty or marked field in Tab order
// (D1280 ②, as FA-36), in Chinese and English. Split from lessor-lease.test.tsx (task book: new
// files ≤ 250 lines).
import {
  type LessorLeaseField,
  lessorLeaseFieldRange,
  lessorLeaseFieldWhole,
  lessorLeaseFields,
} from "@erp/core/contracts/lessor-lease";
import { fa38FieldErrors, fa38Inputs, withFa38 } from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { lessorLeaseEn as en } from "../src/lessor-lease/lessor-lease-labels-en.ts";
import { lessorLeaseZh as zh } from "../src/lessor-lease/lessor-lease-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import {
  blockedNote,
  classification,
  expectNoResult,
  explain,
  fill,
  fixReason,
  input,
  issueOf,
  missingReason,
  open,
  rules,
  sampleClassification,
  type,
} from "./lessor-lease-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const fields = lessorLeaseFields;
const invalidMarks = () => document.querySelectorAll("[aria-invalid='true']");

/** What the page says for an issue's field and code; `required` is never marked. */
function issueWords(issue: string) {
  const [field, code] = issue.split(" ") as [LessorLeaseField, string];
  if (code === "invalid")
    return zh[lessorLeaseFieldWhole(field) ? "ll.issue.whole" : "ll.issue.invalid"];
  const [min, max] = lessorLeaseFieldRange(field);
  return zh["ll.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));
}

describe("FAMA-75 lessor-lease field rules", () => {
  it.each(fa38FieldErrors.map((errors) => [errors.issues.join(", "), errors] as const))(
    "%s: every issue is marked under its field at once; no result",
    async (_n, errors) => {
      await open();
      fill(errors.inputs);
      const marked = errors.issues.filter((issue) => !issue.endsWith(" required"));
      for (const issue of marked) {
        const [name] = issue.split(" ") as [LessorLeaseField];
        expect(issueOf(name), issue).toBe(issueWords(issue));
        expect(input(name).getAttribute("aria-invalid")).toBe("true");
      }
      expect(invalidMarks()).toHaveLength(marked.length);
      // n4″: with a field problem the whole-set rule is not judged.
      expect(rules()).toEqual([]);
      const first = errors.issues[0]?.split(" ")[0] as LessorLeaseField;
      expectNoResult(marked.length > 0 ? fixReason(first) : missingReason(first));
    },
  );

  it("P of exactly 20 characters is valid, even with spaces around it; 21 are invalid", async () => {
    await open();
    fill(withFa38({ rent: `${"0".repeat(11)}100000.00` }));
    expect(invalidMarks()).toHaveLength(0);
    expect(classification()).toEqual(sampleClassification);
    fill(withFa38({ rent: `  ${"0".repeat(11)}100000.00  ` }));
    expect(invalidMarks()).toHaveLength(0);
    expect(classification()).toEqual(sampleClassification);
    fill(withFa38({ rent: `${"0".repeat(12)}100000.00` }));
    expect(issueOf("rent")).toBe(zh["ll.issue.invalid"]);
    expectNoResult(fixReason("rent"));
  });

  it.each([
    ["r 6.0", { ratePercent: "6.0" }],
    ["r 06", { ratePercent: "06" }],
    ["n 05", { periods: "05" }],
    ["L 06", { usefulLife: "06" }],
  ] as const)("%s is the sample's value (a′)", async (_case, change) => {
    await open();
    fill(withFa38(change));
    expect(invalidMarks()).toHaveLength(0);
    expect(classification()).toEqual(sampleClassification);
  });

  it.each([
    ["U 0", { unguaranteedResidual: "0" }],
    ["r 0", { ratePercent: "0" }],
  ] as const)("%s is in range", async (_case, change) => {
    await open();
    fill(withFa38(change));
    expect(invalidMarks()).toHaveLength(0);
    expect(classification()).toHaveLength(5);
  });
});

describe("FAMA-75 lessor-lease field reasons", () => {
  it("an empty page asks for every input, names 每期租金 and shows no result", async () => {
    await open();
    for (const name of fields) expect(input(name).value).toBe("");
    expect(invalidMarks()).toHaveLength(0);
    expectNoResult(missingReason("rent"));
    expect(explain().title).toBe("还缺“每期租金”，填完全部输入即显示结果。");
  });

  it("names the first empty field in Tab order, then the next as each is filled", async () => {
    await open();
    for (const name of fields) {
      expectNoResult(missingReason(name));
      type(input(name), fa38Inputs[name]);
    }
    expect(classification()).toEqual(sampleClassification);
    expect(explain().title).toBe("");
    expect(blockedNote()).toBe(zh["ll.privacy"]);
  });

  it.each([
    ["an empty field before it", { rent: "", ratePercent: "20.01" }, "ratePercent"],
    ["a later marked field", { rent: "", periods: "5.0", usefulLife: "101" }, "periods"],
  ] as const)("names the first marked field despite %s", async (_case, change, field) => {
    await open();
    fill(withFa38(change));
    expectNoResult(fixReason(field));
  });

  it("names the English label in English, in curly quotes", async () => {
    await open("", [], en);
    expect(explain(en).title).toBe(
      "\u201CRent per period\u201D is missing; fill in every input to see the result.",
    );
    fill(withFa38({ ratePercent: "6%" }));
    expect(explain(en).title).toBe("Fix \u201CImplicit rate per period (%)\u201D first.");
  });
});
