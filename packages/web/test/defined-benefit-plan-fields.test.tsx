// FAMA-84 (D1326): the defined-benefit-plan page's field rules — n1–n4 and the other field errors
// marked under their fields with no result and no whole-set rule, A1 at 20/21 characters and
// trimmed before it is calculated, zeros in range, DBO1 at 0.01 (in range, so only the whole-set
// rule speaks), A1 870.0 and 0870 (a′), and the reason naming the first empty or marked field in
// Tab order (D1280 ②, as FA-40), in Chinese and English.
import {
  type DefinedBenefitPlanField,
  definedBenefitPlanFieldRange,
  definedBenefitPlanFields,
} from "@erp/core/contracts/defined-benefit-plan";
import { fa41FieldErrors, fa41Inputs, withFa41 } from "@erp/core/textbook";
import { afterEach, describe, expect, it } from "vitest";
import { definedBenefitPlanEn as en } from "../src/defined-benefit-plan/defined-benefit-plan-labels-en.ts";
import { definedBenefitPlanZh as zh } from "../src/defined-benefit-plan/defined-benefit-plan-labels.ts";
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
  resetPage,
  rules,
  sampleTables,
  tables,
  type,
} from "./defined-benefit-plan-support.tsx";

afterEach(resetPage);

const invalidMarks = () => document.querySelectorAll("[aria-invalid='true']");
const fieldOf = (issue: string) => issue.split(" ")[0] as DefinedBenefitPlanField;

/** What the page says for an issue's field and code; `required` is never marked. */
function issueWords(issue: string) {
  const [field, code] = issue.split(" ") as [DefinedBenefitPlanField, string];
  if (code === "invalid") return zh["dbp.issue.invalid"];
  const [min, max] = definedBenefitPlanFieldRange(field);
  return zh["dbp.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));
}

/** The page after FA-41 with `change` typed in. */
async function changed(change: Partial<Record<DefinedBenefitPlanField, string>>) {
  await open();
  fill(withFa41(change));
}

describe("FAMA-84 defined-benefit-plan field rules", () => {
  it.each(fa41FieldErrors.map((errors) => [errors.issues.join(", "), errors] as const))(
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
      // A1 1,200 with SC empty: with a field problem the whole-set rule is not judged.
      expect(rules()).toEqual([]);
      const first = fieldOf(marked[0] ?? errors.issues[0] ?? "");
      expectNoResult(marked.length > 0 ? fixReason(first) : missingReason(first));
    },
  );

  it("n1 and n2 state the discount rate's and the closing obligation's own ranges", async () => {
    await changed({ discountRate: "100.01", closingObligation: "0" });
    expect(issueOf("discountRate")).toBe("须在 0.00 到 100.00 之间。");
    expect(issueOf("closingObligation")).toBe("须在 0.01 到 999,999,999.99 之间。");
  });

  it("A1 of exactly 20 characters is valid, even with spaces around it; 21 are invalid", async () => {
    await changed({ closingAssets: "870.00".padStart(20, "0") });
    expect(invalidMarks()).toHaveLength(0);
    expect(tables()).toEqual(sampleTables);
    fill(withFa41({ closingAssets: `  ${"870.00".padStart(20, "0")}  ` }));
    expect(invalidMarks()).toHaveLength(0);
    expect(tables()).toEqual(sampleTables);
    fill(withFa41({ closingAssets: "870.00".padStart(21, "0") }));
    expect(issueOf("closingAssets")).toBe(zh["dbp.issue.invalid"]);
    expectNoResult(fixReason("closingAssets"));
  });

  it.each([
    ["A1 870.0", { closingAssets: "870.0" }],
    ["A1 0870", { closingAssets: "0870" }],
    ["A1 870", { closingAssets: "870" }],
  ] as const)("%s is the sample's value (a′)", async (_case, change) => {
    await changed(change);
    expect(invalidMarks()).toHaveLength(0);
    expect(tables()).toEqual(sampleTables);
  });

  it.each([
    ["DBO0 0 with A0 0", { openingObligation: "0", openingAssets: "0" }],
    ["A0 0", { openingAssets: "0" }],
    ["r 0 (f)", { discountRate: "0" }],
    ["r 100", { discountRate: "100" }],
    ["SC 0", { currentServiceCost: "0" }],
    ["C 0", { contributions: "0" }],
    ["B 0", { benefitsPaid: "0" }],
    ["A1 0", { closingAssets: "0" }],
  ] as const)("%s is in range", async (_case, change) => {
    await changed(change);
    expect(invalidMarks()).toHaveLength(0);
    expect(tables().map((rows) => rows.length)).toEqual([7, 7, 7]);
  });

  it("a closing obligation of 0.01 is in range: the field accepts it and only the whole-set rule speaks", async () => {
    await changed({ closingObligation: "0.01" });
    expect(invalidMarks()).toHaveLength(0);
    expect(rules()).toEqual([zh["dbp.rule.plan_surplus"]]);
  });
});

describe("FAMA-84 defined-benefit-plan field reasons", () => {
  it("an empty page asks for every amount, names 期初设定受益义务现值 and shows no result", async () => {
    await open();
    for (const name of definedBenefitPlanFields) expect(input(name).value).toBe("");
    expect(invalidMarks()).toHaveLength(0);
    expectNoResult(missingReason("openingObligation"));
    expect(explain().title).toBe("还缺“期初设定受益义务现值”，填完全部输入即显示结果。");
  });

  it("names the first empty field in Tab order, then the next as each is filled", async () => {
    await open();
    for (const name of definedBenefitPlanFields) {
      expectNoResult(missingReason(name));
      type(input(name), fa41Inputs[name]);
    }
    expect(tables()).toEqual(sampleTables);
    expect(explain().title).toBe("");
    expect(blockedNote()).toBe(zh["dbp.privacy"]);
  });

  it.each([
    ["an empty field before it", { openingObligation: "", benefitsPaid: "-0" }, "benefitsPaid"],
    [
      "a later marked field",
      { openingObligation: "", contributions: "1.005", closingAssets: "1e3" },
      "contributions",
    ],
  ] as const)("names the first marked field despite %s", async (_case, change, field) => {
    await changed(change);
    expectNoResult(fixReason(field));
  });

  it("names SC when it is cleared (n4) and A1 when it is 870元 (n3)", async () => {
    await changed({ currentServiceCost: "" });
    expectNoResult("还缺“当期服务成本”，填完全部输入即显示结果。");
    fill(withFa41({ closingAssets: "870元" }));
    expectNoResult("先修正“期末计划资产公允价值”。");
  });

  it("names the English label in English, in curly quotes", async () => {
    await open("", [], en);
    expect(explain(en).title).toBe(
      "\u201COpening defined benefit obligation\u201D is missing; fill in every input to see the result.",
    );
    fill(withFa41({ closingAssets: "870元" }));
    expect(explain(en).title).toBe("Fix \u201CClosing fair value of plan assets\u201D first.");
  });
});
