// FAMA-85 (D1327): the convertible-bond page's field rules — n1–n7 and the rest marked under their
// fields with no stale result, F at 20/21 characters and trimmed before it is measured, c 10.00
// and 010 and n 010 read as the sample's (a′), the term, conversion ratio and call year asking for
// whole numbers, and the reason naming the first empty or marked field in Tab order (D1280 ②, as
// FA-36), in Chinese and English. Split from convertible-bond.test.tsx (task book: new files ≤
// 250 lines).
import {
  type ConvertibleBondField,
  convertibleBondFieldRange,
  convertibleBondFields,
  convertibleBondFieldWhole,
} from "@erp/core/contracts/convertible-bond";
import { ma39FieldErrors, ma39Inputs, withMa39 } from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { convertibleBondEn as en } from "../src/convertible-bond/convertible-bond-labels-en.ts";
import { convertibleBondZh as zh } from "../src/convertible-bond/convertible-bond-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import {
  blockedNote,
  expectNoResult,
  explain,
  fill,
  financing,
  fixReason,
  input,
  issueOf,
  missingReason,
  open,
  rules,
  sampleFinancing,
  type,
} from "./convertible-bond-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const fields = convertibleBondFields;
const invalidMarks = () => document.querySelectorAll("[aria-invalid='true']");

/** What the page says for an issue's field and code; `required` is never marked. */
function issueWords(issue: string) {
  const [field, code] = issue.split(" ") as [ConvertibleBondField, string];
  if (code === "invalid")
    return zh[convertibleBondFieldWhole(field) ? "cvb.issue.whole" : "cvb.issue.invalid"];
  const [min, max] = convertibleBondFieldRange(field);
  return zh["cvb.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));
}

const caseNames = [
  "n1 (n 11)",
  "n2 (k 8.5)",
  "n3 (c 10%)",
  "n4 (R empty)",
  "n5 (T 100)",
  "n6 (P −0)",
  "n7 (rd 0)",
  "k 8.0",
  "R 10001",
  "F 1e3",
  "g 6%",
  "C 0",
  "ke 100",
  "S0 22.001",
  "F 21 characters",
  "r1 with ke empty",
  "several at once",
];

describe("FAMA-85 convertible-bond field rules", () => {
  it("names every field-error case", () => {
    expect(caseNames).toHaveLength(ma39FieldErrors.length);
  });

  it.each(ma39FieldErrors.map((errors, at) => [caseNames[at], errors] as const))(
    "%s: every issue is marked under its field at once; no result and no rule",
    async (_n, errors) => {
      await open();
      fill(errors.inputs);
      const marked = errors.issues.filter((issue) => !issue.endsWith(" required"));
      for (const issue of marked) {
        const [name] = issue.split(" ") as [ConvertibleBondField];
        expect(issueOf(name), issue).toBe(issueWords(issue));
        expect(input(name).getAttribute("aria-invalid")).toBe("true");
      }
      expect(invalidMarks()).toHaveLength(marked.length);
      // r1 with ke empty: with a field problem the whole-set rule is not judged.
      expect(rules()).toEqual([]);
      // D1280 ②: a marked field is named before any empty one.
      const first = (marked[0] ?? errors.issues[0])?.split(" ")[0] as ConvertibleBondField;
      expectNoResult(marked.length > 0 ? fixReason(first) : missingReason(first));
    },
  );

  it("F of exactly 20 characters is valid, even with spaces around it; 21 are invalid", async () => {
    await open();
    fill(withMa39({ faceValue: "1000".padStart(20, "0") }));
    expect(invalidMarks()).toHaveLength(0);
    expect(financing()).toEqual(sampleFinancing);
    fill(withMa39({ faceValue: `  ${"1000".padStart(20, "0")}  ` }));
    expect(invalidMarks()).toHaveLength(0);
    expect(financing()).toEqual(sampleFinancing);
    fill(withMa39({ faceValue: "1000".padStart(21, "0") }));
    expect(issueOf("faceValue")).toBe(zh["cvb.issue.invalid"]);
    expectNoResult(fixReason("faceValue"));
  });

  it.each([
    ["c 10.00", { couponRate: "10.00" }],
    ["c 010", { couponRate: "010" }],
    ["n 010", { term: "010" }],
  ] as const)("%s is the sample's (a′)", async (_case, change) => {
    await open();
    fill(withMa39(change));
    expect(invalidMarks()).toHaveLength(0);
    expect(financing()).toEqual(sampleFinancing);
  });

  it("c 10% asks for a number with at most two places (n3)", async () => {
    await open();
    fill(withMa39({ couponRate: "10%" }));
    expect(issueOf("couponRate")).toBe("请输入数字，最多 2 位小数、20 个字符。");
    expect(explain().title).toBe("先修正“票面利率（%）”。");
  });

  it("k 8.5 and k 8.0 ask for a whole number (n2)", async () => {
    await open();
    for (const callYear of ["8.5", "8.0"]) {
      fill(withMa39({ callYear }));
      expect(issueOf("callYear")).toBe("请输入整数，最多 20 个字符。");
      expect(explain().title).toBe("先修正“赎回年份（第几年末）”。");
    }
  });

  it("n 11 is out of range, 1 to 10 (n1)", async () => {
    await open();
    fill(withMa39({ term: "11" }));
    expect(issueOf("term")).toBe("须在 1 到 10 之间。");
  });
});

describe("FAMA-85 convertible-bond field reasons", () => {
  it("an empty page asks for every input, names 每张面值 and shows no result", async () => {
    await open();
    for (const name of fields) expect(input(name).value).toBe("");
    expect(invalidMarks()).toHaveLength(0);
    expectNoResult(missingReason("faceValue"));
    expect(explain().title).toBe("还缺“每张面值”，填完全部输入即显示结果。");
  });

  it("names the first empty field in Tab order, then the next as each is filled", async () => {
    await open();
    for (const name of fields) {
      expectNoResult(missingReason(name));
      type(input(name), ma39Inputs[name]);
    }
    expect(financing()).toEqual(sampleFinancing);
    expect(explain().title).toBe("");
    expect(blockedNote()).toBe(zh["cvb.privacy"]);
  });

  it.each([
    ["an empty field before it", { faceValue: "", sharePrice: "22.001" }, "sharePrice"],
    ["a later marked field", { faceValue: "", term: "0", growthRate: "6%" }, "term"],
  ] as const)("names the first marked field despite %s", async (_case, change, field) => {
    await open();
    fill(withMa39(change));
    expectNoResult(fixReason(field));
  });

  it("names the English label in English, in curly quotes", async () => {
    await open("", [], en);
    expect(explain(en).title).toBe(
      "\u201CFace value per bond\u201D is missing; fill in every input to see the result.",
    );
    fill(withMa39({ conversionRatio: "40.5" }));
    expect(explain(en).title).toBe("Fix \u201CConversion ratio (shares per bond)\u201D first.");
  });
});
