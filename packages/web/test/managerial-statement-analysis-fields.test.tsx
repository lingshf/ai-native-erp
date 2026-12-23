// FAMA-89 (D1337): the managerial statement analysis page's field rules — n1–n8 marked under their
// fields with no result, the 21-character S1 and a trimmed 20-character one, S1 7560000.00 and
// 07560000 read as the sample's (a′), n4's D1 1.234 naming 本年净负债, the Tab order, each
// field's keyboard, the reason naming the first empty or marked field in Tab order (D1280 ②, as
// FA-36) and the same msa.* keys in both languages. As FAMA-87's project-sensitivity-fields.test.tsx.
import {
  type ManagerialStatementAnalysisField,
  managerialStatementAnalysisFieldRange,
  managerialStatementAnalysisFields,
} from "@erp/core/contracts/managerial-statement-analysis";
import { ma41FieldErrors, ma41Inputs, withMa41 } from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { decimalText } from "../src/management/page-text.ts";
import { managerialStatementAnalysisEn as en } from "../src/managerial-statement-analysis/managerial-statement-analysis-labels-en.ts";
import { managerialStatementAnalysisZh as zh } from "../src/managerial-statement-analysis/managerial-statement-analysis-labels.ts";
import {
  blockedNote,
  dupont,
  expectNoResult,
  explain,
  fill,
  fixReason,
  input,
  issueOf,
  missingReason,
  open,
  rules,
  sampleButton,
  sampleDupont,
  sampleSubstitution,
  sampleSummary,
  substitution,
  summary,
  type Text,
  tab,
  type,
} from "./managerial-statement-analysis-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const fields = managerialStatementAnalysisFields;
const invalidMarks = () => document.querySelectorAll("[aria-invalid='true']");
/** The sample's three tables, as a value that reads as MA-41 must show. */
const expectSample = () => {
  expect(invalidMarks()).toHaveLength(0);
  expect(summary()).toEqual(sampleSummary);
  expect(dupont()).toEqual(sampleDupont);
  expect(substitution()).toEqual(sampleSubstitution);
};

/** What the page says for an issue's field and code; `required` is never marked. */
function issueWords(issue: string) {
  const [field, code] = issue.split(" ") as [ManagerialStatementAnalysisField, string];
  if (code === "invalid") return zh["msa.issue.invalid"];
  const [min, max] = managerialStatementAnalysisFieldRange(field);
  return zh["msa.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));
}

const caseNames = [
  "n1 (S0 empty)",
  "n2 (S0 spaces)",
  "n3 (I1 -1)",
  "n4 (D1 1.234)",
  "n5 (P0 1e3)",
  "n6 (S1 21 characters)",
  "n7 (D1 0)",
  "n8 (A0 1,000,000,000)",
];

describe("FAMA-89 managerial statement analysis field rules", () => {
  it("names every field-error case", () => {
    expect(caseNames).toHaveLength(ma41FieldErrors.length);
  });

  it.each(ma41FieldErrors.map((errors, at) => [caseNames[at], errors] as const))(
    "%s: every issue is marked under its field at once; no result and no rule",
    async (_n, errors) => {
      await open();
      fill(errors.inputs);
      const marked = errors.issues.filter((issue) => !issue.endsWith(" required"));
      for (const issue of marked) {
        const [name] = issue.split(" ") as [ManagerialStatementAnalysisField];
        expect(issueOf(name), issue).toBe(issueWords(issue));
        expect(input(name).getAttribute("aria-invalid")).toBe("true");
      }
      expect(invalidMarks()).toHaveLength(marked.length);
      expect(rules()).toEqual([]);
      // D1280 ②: a marked field is named before any empty one.
      const first = (marked[0] ?? errors.issues[0])?.split(
        " ",
      )[0] as ManagerialStatementAnalysisField;
      expectNoResult(marked.length > 0 ? fixReason(first) : missingReason(first));
    },
  );

  it("n4: D1 1.234 names 本年净负债", async () => {
    await open();
    fill(withMa41({ currentNetDebt: "1.234" }));
    expect(issueOf("currentNetDebt")).toBe("请输入数字，最多 2 位小数、20 个字符。");
    expect(explain().title).toBe("先修正“本年净负债”。");
  });

  it("S1 of exactly 20 characters is valid, even with spaces around it; 21 are invalid", async () => {
    await open();
    fill(withMa41({ currentRevenue: ma41Inputs.currentRevenue.padStart(20, "0") }));
    expectSample();
    fill(withMa41({ currentRevenue: `  ${ma41Inputs.currentRevenue.padStart(20, "0")}  ` }));
    expectSample();
    fill(withMa41({ currentRevenue: ma41Inputs.currentRevenue.padStart(21, "0") }));
    expect(issueOf("currentRevenue")).toBe(zh["msa.issue.invalid"]);
    expectNoResult(fixReason("currentRevenue"));
  });

  it.each([
    ["S1 7560000.00", { currentRevenue: "7560000.00" }],
    ["S1 07560000", { currentRevenue: "07560000" }],
  ] as const)("%s is the sample's (a′)", async (_case, change) => {
    await open();
    fill(withMa41(change));
    expectSample();
  });

  it.each([
    ["I1 84,000", "currentInterest", "84,000"],
    ["D1 -1200000", "currentNetDebt", "-1200000"],
  ] as const)("%s is invalid (a′)", async (_case, name, value) => {
    await open();
    fill(withMa41({ [name]: value }));
    expect(issueOf(name)).toBe(zh["msa.issue.invalid"]);
    expectNoResult(fixReason(name));
  });
});

describe("FAMA-89 managerial statement analysis Tab order, keyboards and keys", () => {
  it("Tab goes S0, P0, I0, A0, D0, S1, P1, I1, A1, D1, then 载入 MA-41, then ✦", async () => {
    await open();
    input("priorRevenue").focus();
    const reached = [document.activeElement];
    for (let step = 0; step < fields.length + 1; step += 1) reached.push(tab() ?? null);
    expect(reached).toEqual([...fields.map(input), sampleButton(), explain()]);
    expect(fields).toEqual([
      "priorRevenue",
      "priorOperatingProfit",
      "priorInterest",
      "priorNetOperatingAssets",
      "priorNetDebt",
      "currentRevenue",
      "currentOperatingProfit",
      "currentInterest",
      "currentNetOperatingAssets",
      "currentNetDebt",
    ]);
  });

  it.each(fields)("%s takes the decimal keyboard", async (name) => {
    await open();
    expect(input(name).getAttribute("inputmode")).toBe("decimal");
  });

  it("names the same msa.* keys in Chinese and English (code readability)", () => {
    const keys = (text: Text) => Object.keys(text).sort();
    expect(keys(en)).toEqual(keys(zh));
    expect(keys(zh).every((key) => key.startsWith("msa."))).toBe(true);
  });
});

describe("FAMA-89 managerial statement analysis field reasons", () => {
  it("an empty page asks for every input, names 上年营业收入 and shows no result", async () => {
    await open();
    for (const name of fields) expect(input(name).value).toBe("");
    expect(invalidMarks()).toHaveLength(0);
    expectNoResult(missingReason("priorRevenue"));
    expect(explain().title).toBe("还缺“上年营业收入”，填完全部输入即显示结果。");
  });

  it("names the first empty field in Tab order, then the next as each is filled", async () => {
    await open();
    for (const name of fields) {
      expectNoResult(missingReason(name));
      type(input(name), ma41Inputs[name]);
    }
    expect(summary()).toEqual(sampleSummary);
    expect(explain().title).toBe("");
    expect(blockedNote()).toBe(zh["msa.privacy"]);
  });

  it.each([
    ["an empty field before it", { priorRevenue: "", currentNetDebt: "1.234" }, "currentNetDebt"],
    [
      "a later marked field",
      { priorRevenue: "", priorInterest: "-1", currentNetDebt: "0" },
      "priorInterest",
    ],
  ] as const)("names the first marked field despite %s", async (_case, change, field) => {
    await open();
    fill(withMa41(change));
    expectNoResult(fixReason(field));
  });

  it("names the English label in English, in curly quotes", async () => {
    await open("", [], en);
    expect(explain(en).title).toBe(
      `\u201C${en["msa.priorRevenue"]}\u201D is missing; fill in every input to see the result.`,
    );
    fill(withMa41({ currentNetDebt: "1.234" }));
    expect(explain(en).title).toBe(`Fix \u201C${en["msa.currentNetDebt"]}\u201D first.`);
  });
});
