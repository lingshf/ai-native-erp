// FAMA-91 (D1341): the working capital financing page's field rules — n1–n8 marked under their
// fields with no result, the 21-character LA and a trimmed 20-character one, LA 5000000.00 and
// 05000000 read as the sample's (a′), n4's VCA 1.234 naming 波动性流动资产（高峰）, the Tab order,
// each field's keyboard, the reason naming the first empty or marked field in Tab order (D1280 ②,
// as FA-36) and the same wcf.* keys in both languages. As FAMA-89's
// managerial-statement-analysis-fields.test.tsx.
import {
  type WorkingCapitalFinancingField,
  workingCapitalFinancingFieldRange,
  workingCapitalFinancingFields,
} from "@erp/core/contracts/working-capital-financing";
import { ma42FieldErrors, ma42Inputs, withMa42 } from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { decimalText } from "../src/management/page-text.ts";
import { workingCapitalFinancingZh as zh } from "../src/working-capital-financing/working-capital-financing-labels.ts";
import { workingCapitalFinancingEn as en } from "../src/working-capital-financing/working-capital-financing-labels-en.ts";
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
  pointsTable,
  rules,
  sampleButton,
  samplePoints,
  sampleSources,
  sourcesTable,
  type Text,
  tab,
  type,
} from "./working-capital-financing-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const fields = workingCapitalFinancingFields;
const invalidMarks = () => document.querySelectorAll("[aria-invalid='true']");
/** The sample's two tables, as a value that reads as MA-42 must show. */
const expectSample = () => {
  expect(invalidMarks()).toHaveLength(0);
  expect(sourcesTable()).toEqual(sampleSources);
  expect(pointsTable()).toEqual(samplePoints);
};

/** What the page says for an issue's field and code; `required` is never marked. */
function issueWords(issue: string) {
  const [field, code] = issue.split(" ") as [WorkingCapitalFinancingField, string];
  if (code === "invalid") return zh["wcf.issue.invalid"];
  const [min, max] = workingCapitalFinancingFieldRange(field);
  return zh["wcf.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));
}

const caseNames = [
  "n1 (LA empty)",
  "n2 (EQ spaces)",
  "n3 (LD -1)",
  "n4 (VCA 1.234)",
  "n5 (OCL 1e3)",
  "n6 (EQ 21 characters)",
  "n7 (SCA 0)",
  "n8 (LA 1,000,000,000)",
];

describe("FAMA-91 working capital financing field rules", () => {
  it("names every field-error case", () => {
    expect(caseNames).toHaveLength(ma42FieldErrors.length);
  });

  it.each(ma42FieldErrors.map((errors, at) => [caseNames[at], errors] as const))(
    "%s: every issue is marked under its field at once; no result and no rule",
    async (_n, errors) => {
      await open();
      fill(errors.inputs);
      const marked = errors.issues.filter((issue) => !issue.endsWith(" required"));
      for (const issue of marked) {
        const [name] = issue.split(" ") as [WorkingCapitalFinancingField];
        expect(issueOf(name), issue).toBe(issueWords(issue));
        expect(input(name).getAttribute("aria-invalid")).toBe("true");
      }
      expect(invalidMarks()).toHaveLength(marked.length);
      expect(rules()).toEqual([]);
      // D1280 ②: a marked field is named before any empty one.
      const first = (marked[0] ?? errors.issues[0])?.split(" ")[0] as WorkingCapitalFinancingField;
      expectNoResult(marked.length > 0 ? fixReason(first) : missingReason(first));
    },
  );

  it("n4: VCA 1.234 names 波动性流动资产（高峰） in ✦'s title and the page's note", async () => {
    await open();
    fill(withMa42({ volatileCurrentAssets: "1.234" }));
    expect(issueOf("volatileCurrentAssets")).toBe("请输入数字，最多 2 位小数、20 个字符。");
    expect(explain().title).toBe("先修正“波动性流动资产（高峰）”。");
    expect(blockedNote()).toBe(explain().title);
  });

  it("LA of exactly 20 characters is valid, even with spaces around it; 21 are invalid", async () => {
    await open();
    fill(withMa42({ longTermAssets: ma42Inputs.longTermAssets.padStart(20, "0") }));
    expectSample();
    fill(withMa42({ longTermAssets: `  ${ma42Inputs.longTermAssets.padStart(20, "0")}  ` }));
    expectSample();
    fill(withMa42({ longTermAssets: ma42Inputs.longTermAssets.padStart(21, "0") }));
    expect(issueOf("longTermAssets")).toBe(zh["wcf.issue.invalid"]);
    expectNoResult(fixReason("longTermAssets"));
  });

  it.each([
    ["LA 5000000.00", { longTermAssets: "5000000.00" }],
    ["LA 05000000", { longTermAssets: "05000000" }],
  ] as const)("%s is the sample's (a′)", async (_case, change) => {
    await open();
    fill(withMa42(change));
    expectSample();
  });

  it.each([
    ["EQ 4,000,000", "equity", "4,000,000"],
    ["LD -2500000", "longTermDebt", "-2500000"],
  ] as const)("%s is invalid (a′)", async (_case, name, value) => {
    await open();
    fill(withMa42({ [name]: value }));
    expect(issueOf(name)).toBe(zh["wcf.issue.invalid"]);
    expectNoResult(fixReason(name));
  });
});

describe("FAMA-91 working capital financing Tab order, keyboards and keys", () => {
  it("Tab goes LA, SCA, VCA, EQ, LD, OCL, then 载入 MA-42, then ✦", async () => {
    await open();
    input("longTermAssets").focus();
    const reached = [document.activeElement];
    for (let step = 0; step < fields.length + 1; step += 1) reached.push(tab() ?? null);
    expect(reached).toEqual([...fields.map(input), sampleButton(), explain()]);
    expect(fields).toEqual([
      "longTermAssets",
      "stableCurrentAssets",
      "volatileCurrentAssets",
      "equity",
      "longTermDebt",
      "operatingCurrentLiabilities",
    ]);
  });

  it.each(fields)("%s takes the decimal keyboard", async (name) => {
    await open();
    expect(input(name).getAttribute("inputmode")).toBe("decimal");
  });

  it("names the same wcf.* keys in Chinese and English (code readability)", () => {
    const keys = (text: Text) => Object.keys(text).sort();
    expect(keys(en)).toEqual(keys(zh));
    expect(keys(zh).every((key) => key.startsWith("wcf."))).toBe(true);
  });
});

describe("FAMA-91 working capital financing field reasons", () => {
  it("an empty page asks for every input, names 长期资产 and shows no result", async () => {
    await open();
    for (const name of fields) expect(input(name).value).toBe("");
    expect(invalidMarks()).toHaveLength(0);
    expectNoResult(missingReason("longTermAssets"));
    expect(explain().title).toBe("还缺“长期资产”，填完全部输入即显示结果。");
  });

  it("names the first empty field in Tab order, then the next as each is filled", async () => {
    await open();
    for (const name of fields) {
      expectNoResult(missingReason(name));
      type(input(name), ma42Inputs[name]);
    }
    expect(sourcesTable()).toEqual(sampleSources);
    expect(explain().title).toBe("");
    expect(blockedNote()).toBe(zh["wcf.privacy"]);
  });

  it.each([
    [
      "an empty field before it",
      { longTermAssets: "", operatingCurrentLiabilities: "1.234" },
      "operatingCurrentLiabilities",
    ],
    [
      "a later marked field",
      { longTermAssets: "", longTermDebt: "-1", operatingCurrentLiabilities: "1e3" },
      "longTermDebt",
    ],
  ] as const)("names the first marked field despite %s", async (_case, change, field) => {
    await open();
    fill(withMa42(change));
    expectNoResult(fixReason(field));
  });

  it("names the English label in English, in curly quotes", async () => {
    await open("", [], en);
    expect(explain(en).title).toBe(
      `\u201C${en["wcf.longTermAssets"]}\u201D is missing; fill in every input to see the result.`,
    );
    fill(withMa42({ volatileCurrentAssets: "1.234" }));
    expect(explain(en).title).toBe(`Fix \u201C${en["wcf.volatileCurrentAssets"]}\u201D first.`);
  });
});
