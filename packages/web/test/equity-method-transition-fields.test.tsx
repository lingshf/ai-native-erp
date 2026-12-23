// FAMA-86 (D1331): the equity-method-transition page's field rules — n1–n6 and the other field
// errors marked under their fields with no result and no whole-set rule, P at 20/21 characters and
// trimmed before it is calculated, zeros in range, n5's "-0" profit read as zero while "-0"
// dividends are invalid, pd 99.99 (in range, so only the whole-set rule speaks), P 2600000.0 and
// 02600000 (a′), the reason naming the first empty or marked field in Tab order (D1280 ②, as
// FA-41) in Chinese and English, and the Tab order, decimal keyboards and Enter on the sample.
import {
  type EquityMethodTransitionField,
  equityMethodTransitionFieldRange,
  equityMethodTransitionFields as fields,
} from "@erp/core/contracts/equity-method-transition";
import {
  fa42Contrasts,
  fa42FieldErrors,
  fa42Inputs,
  fa42RuleBreaks,
  withFa42,
} from "@erp/core/textbook";
import { afterEach, describe, expect, it } from "vitest";
import { equityMethodTransitionEn as en } from "../src/equity-method-transition/equity-method-transition-labels-en.ts";
import { equityMethodTransitionZh as zh } from "../src/equity-method-transition/equity-method-transition-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import {
  adjusted,
  blockedNote,
  expectNoResult,
  explain,
  fill,
  fixReason,
  input,
  issueOf,
  missingReason,
  open,
  press,
  resetPage,
  rules,
  sampleButton,
  sampleTables,
  tab,
  tables,
  type,
} from "./equity-method-transition-support.tsx";

afterEach(resetPage);

const invalidMarks = () => document.querySelectorAll("[aria-invalid='true']");
const fieldOf = (issue: string) => issue.split(" ")[0] as EquityMethodTransitionField;

/** What the page says for an issue's field and code; `required` is never marked. */
function issueWords(issue: string) {
  const [field, code] = issue.split(" ") as [EquityMethodTransitionField, string];
  if (code === "invalid") return zh["emt.issue.invalid"];
  const [min, max] = equityMethodTransitionFieldRange(field);
  return zh["emt.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));
}

/** The page after FA-42 with `change` typed in. */
async function changed(change: Partial<Record<EquityMethodTransitionField, string>>) {
  await open();
  fill(withFa42(change));
}

describe("FAMA-86 equity-method-transition field rules", () => {
  it.each(fa42FieldErrors.map((errors) => [errors.issues.join(", "), errors] as const))(
    "%s: every issue is marked under its field at once; no result and no rule",
    async (_n, errors) => {
      await open();
      fill(errors.inputs);
      const marked = errors.issues.filter((issue) => !issue.endsWith(" required"));
      for (const issue of marked) {
        expect(issueOf(fieldOf(issue)), issue).toBe(issueWords(issue));
        expect(input(fieldOf(issue)).getAttribute("aria-invalid")).toBe("true");
      }
      expect(invalidMarks()).toHaveLength(marked.length);
      // pd 40.01 with r empty: with a field problem the whole-set rule is not judged.
      expect(rules()).toEqual([]);
      const first = fieldOf(marked[0] ?? errors.issues[0] ?? "");
      expectNoResult(marked.length > 0 ? fixReason(first) : missingReason(first));
    },
  );

  it("n1 and n2 state the original and the disposed percentage's own ranges", async () => {
    await changed({ originalPercent: "50.00", disposedPercent: "0" });
    expect(issueOf("originalPercent")).toBe("须在 50.01 到 100.00 之间。");
    expect(issueOf("disposedPercent")).toBe("须在 0.01 到 99.99 之间。");
  });

  it("a signed profit states its range with U+2212", async () => {
    await changed({ priorProfit: "-1000000000" });
    expect(issueOf("priorProfit")).toBe("须在 \u2212999,999,999.99 到 999,999,999.99 之间。");
  });

  it("P of exactly 20 characters is valid, even with spaces around it; 21 are invalid", async () => {
    await changed({ disposalProceeds: "2600000.00".padStart(20, "0") });
    expect(invalidMarks()).toHaveLength(0);
    expect(tables()).toEqual(sampleTables);
    fill(withFa42({ disposalProceeds: `  ${"2600000.00".padStart(20, "0")}  ` }));
    expect(invalidMarks()).toHaveLength(0);
    expect(tables()).toEqual(sampleTables);
    fill(withFa42({ disposalProceeds: "2600000.00".padStart(21, "0") }));
    expect(issueOf("disposalProceeds")).toBe(zh["emt.issue.invalid"]);
    expectNoResult(fixReason("disposalProceeds"));
  });

  it.each([
    ["P 2600000.0", { disposalProceeds: "2600000.0" }],
    ["P 02600000", { disposalProceeds: "02600000" }],
    ["P 2600000", { disposalProceeds: "2600000" }],
  ] as const)("%s is the sample's value (a′)", async (_case, change) => {
    await changed(change);
    expect(invalidMarks()).toHaveLength(0);
    expect(tables()).toEqual(sampleTables);
  });

  it("n5: NPc -0 is valid and reads as zero; D -0 is invalid", async () => {
    await changed({ currentProfit: "0" });
    const zero = tables();
    fill(withFa42({ currentProfit: "-0" }));
    expect(invalidMarks()).toHaveLength(0);
    expect(tables()).toEqual(zero);
    expect(adjusted()[3]?.[1]).toBe("0.00");
    fill(withFa42({ priorDividends: "-0" }));
    expect(issueOf("priorDividends")).toBe(zh["emt.issue.invalid"]);
  });

  it.each([
    ["FV0 0", { acquisitionFairNetAssets: "0" }],
    ["P 0", { disposalProceeds: "0" }],
    ["NPp 0", { priorProfit: "0" }],
    ["D 0", { priorDividends: "0" }],
    ["NPc 0", { currentProfit: "0" }],
    ["OCI 0", { ociChange: "0" }],
    ["r 0 (j)", { reserveRate: "0" }],
    ["r 100", { reserveRate: "100" }],
    ["pd 0.01 with p0 50.01", { originalPercent: "50.01", disposedPercent: "0.01" }],
  ] as const)("%s is in range", async (_case, change) => {
    await changed(change);
    expect(invalidMarks()).toHaveLength(0);
    expect(tables().map((rows) => rows.length)).toEqual([3, 6, 6, 6]);
  });

  it("pd 99.99 is in range: the field accepts it and only the whole-set rule speaks", async () => {
    await changed({ disposedPercent: "99.99" });
    expect(invalidMarks()).toHaveLength(0);
    expect(rules()).toEqual([zh["emt.rule.remaining_below_influence"]]);
  });
});

describe("FAMA-86 equity-method-transition field reasons", () => {
  it("an empty page asks for every value, names 原投资成本 and shows no result", async () => {
    await open();
    for (const name of fields) expect(input(name).value).toBe("");
    expect(invalidMarks()).toHaveLength(0);
    expectNoResult(missingReason("originalCost"));
    expect(explain().title).toBe("还缺“原投资成本”，填完全部输入即显示结果。");
  });

  it("names the first empty field in Tab order, then the next as each is filled", async () => {
    await open();
    for (const name of fields) {
      expectNoResult(missingReason(name));
      type(input(name), fa42Inputs[name]);
    }
    expect(tables()).toEqual(sampleTables);
    expect(explain().title).toBe("");
    expect(blockedNote()).toBe(zh["emt.privacy"]);
  });

  it.each([
    ["an empty field before it", { originalCost: "", priorDividends: "-0" }, "priorDividends"],
    [
      "a later marked field",
      { originalCost: "", disposalProceeds: "1.005", ociChange: "1e3" },
      "disposalProceeds",
    ],
  ] as const)("names the first marked field despite %s", async (_case, change, field) => {
    await changed(change);
    expectNoResult(fixReason(field));
  });

  it("names r when it is cleared (n4) and NPp when it is 1,500,000 (n3)", async () => {
    await changed({ reserveRate: "" });
    expectNoResult("还缺“盈余公积提取比例（%）”，填完全部输入即显示结果。");
    fill(withFa42({ priorProfit: "1,500,000" }));
    expectNoResult("先修正“以前年度净利润（亏损为负）”。");
  });

  it("names the English label in English, in curly quotes", async () => {
    await open("", [], en);
    expect(explain(en).title).toBe(
      "\u201COriginal investment cost\u201D is missing; fill in every input to see the result.",
    );
    fill(withFa42({ priorProfit: "1,500,000" }));
    expect(explain(en).title).toBe("Fix \u201CPrior years' profit (loss negative)\u201D first.");
  });
});

/** The Tab stops of the inputs card. */
const tabStops = () => [
  ...document.querySelectorAll<HTMLElement>(".emt-inputs input, .emt-inputs button"),
];

describe("FAMA-86 equity-method-transition inputs and keyboard", () => {
  it("every value keeps the same ten fields shown and checked (rules 24, 26)", async () => {
    await open("?sample=FA-42");
    const values = [fa42Contrasts.w1, fa42Contrasts.w3, ...fa42FieldErrors, ...fa42RuleBreaks];
    for (const { inputs } of values) {
      fill(inputs);
      for (const name of fields) expect(input(name)).toBeTruthy();
      expect(tabStops()).toHaveLength(11);
    }
  });

  it("Tab goes C0, p0, FV0, pd, P, NPp, D, NPc, OCI, r, then 载入 FA-42, then ✦", async () => {
    await open();
    input("originalCost").focus();
    const reached = [document.activeElement];
    for (let step = 0; step < fields.length + 1; step += 1) reached.push(tab() ?? null);
    expect(fields).toEqual([
      "originalCost",
      "originalPercent",
      "acquisitionFairNetAssets",
      "disposedPercent",
      "disposalProceeds",
      "priorProfit",
      "priorDividends",
      "currentProfit",
      "ociChange",
      "reserveRate",
    ]);
    expect(reached).toEqual([...fields.map(input), sampleButton(), explain()]);
  });

  it.each(fields)("%s takes the decimal keyboard", async (name) => {
    await open();
    expect(input(name).getAttribute("inputmode")).toBe("decimal");
  });

  it("Enter on 载入 FA-42 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("reserveRate").value).toBe(fa42Inputs.reserveRate);
    expect(tables()).toEqual(sampleTables);
  });
});
