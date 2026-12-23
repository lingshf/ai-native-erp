// FAMA-87 (D1332): the project sensitivity page's field rules — n1–n8 and the rest of the task
// book's cases marked under their fields with no result, the 21-character F and a trimmed
// 20-character one, p 100.00 and 0100 and Q 010000 read as the sample's (a′), the life and the
// volume asking for whole numbers, the Tab order, each field's keyboard, the reason naming the
// first empty or marked field in Tab order (D1280 ②, as FA-36) and the same pjs.* keys in both
// languages. As FAMA-85's convertible-bond-fields.test.tsx.
import {
  type ProjectSensitivityField,
  projectSensitivityFieldRange,
  projectSensitivityFields,
  projectSensitivityFieldWhole,
} from "@erp/core/contracts/project-sensitivity";
import { ma40FieldErrors, ma40Inputs, withMa40 } from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { decimalText } from "../src/management/page-text.ts";
import { projectSensitivityEn as en } from "../src/project-sensitivity/project-sensitivity-labels-en.ts";
import { projectSensitivityZh as zh } from "../src/project-sensitivity/project-sensitivity-labels.ts";
import {
  blockedNote,
  breakEven,
  expectNoResult,
  explain,
  fill,
  fixReason,
  input,
  issueOf,
  missingReason,
  npv,
  open,
  rules,
  sampleBreakEven,
  sampleButton,
  sampleNpv,
  sampleSensitivity,
  sensitivity,
  type Text,
  tab,
  type,
} from "./project-sensitivity-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const fields = projectSensitivityFields;
const invalidMarks = () => document.querySelectorAll("[aria-invalid='true']");
/** The sample's three tables, as a contrast that reads as MA-40 must show. */
const expectSample = () => {
  expect(invalidMarks()).toHaveLength(0);
  expect(npv()).toEqual(sampleNpv);
  expect(breakEven()).toEqual(sampleBreakEven);
  expect(sensitivity()).toEqual(sampleSensitivity);
};

/** What the page says for an issue's field and code; `required` is never marked. */
function issueWords(issue: string) {
  const [field, code] = issue.split(" ") as [ProjectSensitivityField, string];
  if (code === "invalid")
    return zh[projectSensitivityFieldWhole(field) ? "pjs.issue.whole" : "pjs.issue.invalid"];
  const [min, max] = projectSensitivityFieldRange(field);
  return zh["pjs.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));
}

const caseNames = [
  "n1 (n 11)",
  "n2 (Q 100.5)",
  "n3 (T 25%)",
  "n4 (p empty)",
  "n5 (r 0)",
  "n6 (I −0)",
  "n7 (T 100)",
  "n8 (F 0)",
  "n 5.0",
  "I 1e3",
  "Q 100000",
  "p 100.001",
  "F 21 characters",
  "p 60 (y) with T empty",
  "several at once",
];

describe("FAMA-87 project sensitivity field rules", () => {
  it("names every field-error case", () => {
    expect(caseNames).toHaveLength(ma40FieldErrors.length);
  });

  it.each(ma40FieldErrors.map((errors, at) => [caseNames[at], errors] as const))(
    "%s: every issue is marked under its field at once; no result and no rule",
    async (_n, errors) => {
      await open();
      fill(errors.inputs);
      const marked = errors.issues.filter((issue) => !issue.endsWith(" required"));
      for (const issue of marked) {
        const [name] = issue.split(" ") as [ProjectSensitivityField];
        expect(issueOf(name), issue).toBe(issueWords(issue));
        expect(input(name).getAttribute("aria-invalid")).toBe("true");
      }
      expect(invalidMarks()).toHaveLength(marked.length);
      // p 60 with T empty: with a field problem the whole-set rule is not judged.
      expect(rules()).toEqual([]);
      // D1280 ②: a marked field is named before any empty one.
      const first = (marked[0] ?? errors.issues[0])?.split(" ")[0] as ProjectSensitivityField;
      expectNoResult(marked.length > 0 ? fixReason(first) : missingReason(first));
    },
  );

  it("F of exactly 20 characters is valid, even with spaces around it; 21 are invalid", async () => {
    await open();
    fill(withMa40({ fixedCost: ma40Inputs.fixedCost.padStart(20, "0") }));
    expectSample();
    fill(withMa40({ fixedCost: `  ${ma40Inputs.fixedCost.padStart(20, "0")}  ` }));
    expectSample();
    fill(withMa40({ fixedCost: ma40Inputs.fixedCost.padStart(21, "0") }));
    expect(issueOf("fixedCost")).toBe(zh["pjs.issue.invalid"]);
    expectNoResult(fixReason("fixedCost"));
  });

  it.each([
    ["p 100.00", { price: "100.00" }],
    ["p 0100", { price: "0100" }],
    ["Q 010000", { volume: "010000" }],
  ] as const)("%s is the sample's (a′)", async (_case, change) => {
    await open();
    fill(withMa40(change));
    expectSample();
  });

  it("T 25% asks for a number with at most two places (n3)", async () => {
    await open();
    fill(withMa40({ taxRate: "25%" }));
    expect(issueOf("taxRate")).toBe("请输入数字，最多 2 位小数、20 个字符。");
    expect(explain().title).toBe("先修正“所得税税率（%）”。");
  });

  it("Q 100.5 and n 5.0 ask for a whole number (n2)", async () => {
    await open();
    for (const [field, value] of [
      ["volume", "100.5"],
      ["life", "5.0"],
    ] as const) {
      fill(withMa40({ [field]: value }));
      expect(issueOf(field)).toBe("请输入整数，最多 20 个字符。");
      expect(explain().title).toBe(fixReason(field));
    }
  });

  it("n 11 is out of range, 1 to 10 (n1)", async () => {
    await open();
    fill(withMa40({ life: "11" }));
    expect(issueOf("life")).toBe("须在 1 到 10 之间。");
  });
});

describe("FAMA-87 project sensitivity Tab order, keyboards and keys", () => {
  it("Tab goes I, n, Q, p, v, F, T, r, then 载入 MA-40, then ✦", async () => {
    await open();
    input("investment").focus();
    const reached = [document.activeElement];
    for (let step = 0; step < fields.length + 1; step += 1) reached.push(tab() ?? null);
    expect(reached).toEqual([...fields.map(input), sampleButton(), explain()]);
  });

  it("names two whole-number fields: the life and the volume", () => {
    expect(fields.filter(projectSensitivityFieldWhole)).toEqual(["life", "volume"]);
  });

  const keyboards: readonly (readonly [ProjectSensitivityField, string])[] = fields.map((name) => [
    name,
    ["life", "volume"].includes(name) ? "numeric" : "decimal",
  ]);
  it.each(keyboards)("%s takes the %s keyboard", async (name, mode) => {
    await open();
    expect(input(name).getAttribute("inputmode")).toBe(mode);
  });

  it("names the same pjs.* keys in Chinese and English (code readability)", () => {
    const keys = (text: Text) => Object.keys(text).sort();
    expect(keys(en)).toEqual(keys(zh));
    expect(keys(zh).every((key) => key.startsWith("pjs."))).toBe(true);
  });
});

describe("FAMA-87 project sensitivity field reasons", () => {
  it("an empty page asks for every input, names 初始投资 and shows no result", async () => {
    await open();
    for (const name of fields) expect(input(name).value).toBe("");
    expect(invalidMarks()).toHaveLength(0);
    expectNoResult(missingReason("investment"));
    expect(explain().title).toBe("还缺“初始投资”，填完全部输入即显示结果。");
  });

  it("names the first empty field in Tab order, then the next as each is filled", async () => {
    await open();
    for (const name of fields) {
      expectNoResult(missingReason(name));
      type(input(name), ma40Inputs[name]);
    }
    expect(npv()).toEqual(sampleNpv);
    expect(explain().title).toBe("");
    expect(blockedNote()).toBe(zh["pjs.privacy"]);
  });

  it.each([
    ["an empty field before it", { investment: "", price: "100.001" }, "price"],
    ["a later marked field", { investment: "", life: "0", taxRate: "25%" }, "life"],
  ] as const)("names the first marked field despite %s", async (_case, change, field) => {
    await open();
    fill(withMa40(change));
    expectNoResult(fixReason(field));
  });

  it("names the English label in English, in curly quotes", async () => {
    await open("", [], en);
    expect(explain(en).title).toBe(
      `\u201C${en["pjs.investment"]}\u201D is missing; fill in every input to see the result.`,
    );
    fill(withMa40({ volume: "100.5" }));
    expect(explain(en).title).toBe(`Fix \u201C${en["pjs.volume"]}\u201D first.`);
  });
});
