// FAMA-96 (D1361): the contract costs page's field rules — n1–n10 marked under their fields with
// no result and no whole-set rule, n2's spaces trimmed, " 0120000.5 " the canonical 120,000.50
// and " 060 " the period 60, 20 and 21 characters, the month fields' whole-number hint, the
// bounds, the reason naming the first empty or marked field in Tab order (D1280 ②) in Chinese and
// English; the Tab order of the eight fields, the keyboards and Enter on the sample.
import {
  type ContractCostsField,
  contractCostsFieldRange,
  contractCostsFields as fields,
  contractCostsFieldWhole,
} from "@erp/core/contracts/contract-costs";
import {
  fa47ContractCosts as sample,
  fa47Contrasts,
  fa47FieldErrors,
  fa47Inputs,
  withFa47,
} from "@erp/core/textbook";
import { afterEach, describe, expect, it } from "vitest";
import { contractCostsEn as en } from "../src/contract-costs/contract-costs-labels-en.ts";
import { contractCostsZh as zh } from "../src/contract-costs/contract-costs-labels.ts";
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
  press,
  resetPage,
  rules,
  sampleButton,
  tab,
  tables,
  tablesOf,
  type,
} from "./contract-costs-support.tsx";

afterEach(resetPage);

const invalidMarks = () => document.querySelectorAll("[aria-invalid='true']");
const fieldOf = (issue: string) => issue.split(" ")[0] as ContractCostsField;
const wholeFields = fields.filter(contractCostsFieldWhole);
const decimalFields = fields.filter((name) => !contractCostsFieldWhole(name));

/** What the page says for an issue's field and code; `required` is never marked. */
function issueWords(issue: string) {
  const [field, code] = issue.split(" ") as [ContractCostsField, string];
  if (code === "invalid")
    return zh[contractCostsFieldWhole(field) ? "ccs.issue.whole" : "ccs.issue.invalid"];
  const [min, max] = contractCostsFieldRange(field);
  return zh["ccs.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));
}

/** The page with FA-47 and `change` typed in. */
async function changed(change: Partial<Record<ContractCostsField, string>>) {
  await open();
  fill(withFa47(change));
}

describe("FAMA-96 contract costs field rules", () => {
  it.each(fa47FieldErrors.map((errors) => [errors.issues.join(", "), errors] as const))(
    "%s: the issue is marked under its field at once; no result and no rule",
    async (_n, errors) => {
      await open();
      fill(errors.inputs);
      const marked = errors.issues.filter((issue) => !issue.endsWith(" required"));
      for (const issue of marked) {
        expect(issueOf(fieldOf(issue)), issue).toBe(issueWords(issue));
        expect(input(fieldOf(issue)).getAttribute("aria-invalid")).toBe("true");
      }
      expect(invalidMarks()).toHaveLength(marked.length);
      expect(rules()).toEqual([]);
      const first = fieldOf(marked[0] ?? errors.issues[0] ?? "");
      expectNoResult(marked.length > 0 ? fixReason(first) : missingReason(first));
    },
  );

  it("n7, n8 and n9 state each field's own range", async () => {
    await changed({ incrementalCost: "10000000", amortisationMonths: "0", elapsedMonths: "121" });
    expect(issueOf("incrementalCost")).toBe("须在 0.00 到 9,999,999.99 之间。");
    expect(issueOf("amortisationMonths")).toBe("须在 1 到 120 之间。");
    expect(issueOf("elapsedMonths")).toBe("须在 0 到 120 之间。");
  });

  it("n2: three spaces are trimmed to nothing: 剩余对价 is missing", async () => {
    await changed({ remainingConsideration: "   " });
    expect(input("remainingConsideration").value).toBe("");
    expect(invalidMarks()).toHaveLength(0);
    expectNoResult("还缺“剩余对价”，填完全部输入即显示结果。");
  });

  it('" 0120000.5 " and " 060 " are trimmed and valid: 120,000.50 and 60 months', async () => {
    await changed({ incrementalCost: " 0120000.5 ", amortisationMonths: " 060 " });
    expect(input("incrementalCost").value).toBe("0120000.5");
    expect(input("amortisationMonths").value).toBe("060");
    expect(invalidMarks()).toHaveLength(0);
    expect(tables()[0]?.[1][0]).toEqual([zh["ccs.row.incurred"], "145,000.50", "410,000.00"]);
  });

  it("20 characters are valid; 21 are invalid (n6)", async () => {
    await changed({ incrementalCost: "120000.00".padStart(20, "0") });
    expect(invalidMarks()).toHaveLength(0);
    expect(tables()).toEqual(tablesOf(sample));
    fill(withFa47({ incrementalCost: "120000.00".padStart(21, "0") }));
    expect(issueOf("incrementalCost")).toBe(zh["ccs.issue.invalid"]);
    expectNoResult(fixReason("incrementalCost"));
  });

});

describe("FAMA-96 contract costs invalid values and bounds", () => {
  it.each(["-0", "25%", "1e3", "-1", "25,000", "25000.005"])("A2 %s is invalid", async (value) => {
    await changed({ otherAcquisitionCost: value });
    expect(issueOf("otherAcquisitionCost")).toBe(zh["ccs.issue.invalid"]);
    expectNoResult(fixReason("otherAcquisitionCost"));
  });

  it.each(
    wholeFields.flatMap((name) =>
      ["12.5", "12.0", "-1", "1e1", "1,2"].map((value) => [name, value] as const),
    ),
  )("%s %s is not a whole number: the whole-number hint", async (name, value) => {
    await changed({});
    type(input(name), value);
    expect(issueOf(name)).toBe("请输入整数，最多 20 个字符。");
    expectNoResult(fixReason(name));
  });

  it("the bounds are in range: amounts 0 and at most, T 1 to 120, m 0 to 120, w", async () => {
    await changed({ otherAcquisitionCost: "0", otherFulfilmentCost: "0", costsToCome: "0" });
    expect(invalidMarks()).toHaveLength(0);
    fill({ amortisationMonths: "1", elapsedMonths: "0", remainingConsideration: "9999999.99" });
    expect(invalidMarks()).toHaveLength(0);
    expect(tables()).toHaveLength(2);
    fill({ amortisationMonths: "120", elapsedMonths: "120", incrementalCost: "9999999.99" });
    expect(invalidMarks()).toHaveLength(0);
    expect(rules()).toEqual([]);
    expect(tables()).toHaveLength(2);
    fill(fa47Contrasts.w?.inputs ?? {});
    expect(invalidMarks()).toHaveLength(0);
    expect(tables()).toEqual(tablesOf(fa47Contrasts.w ?? sample));
  });
});

describe("FAMA-96 contract costs field reasons", () => {
  it("an empty page asks for every value, names 增量取得成本 and shows no result", async () => {
    await open();
    expect(invalidMarks()).toHaveLength(0);
    expectNoResult("还缺“增量取得成本”，填完全部输入即显示结果。");
  });

  it("names the first empty field in Tab order, then the next as each is filled", async () => {
    await open();
    for (const name of fields) {
      expectNoResult(missingReason(name));
      type(input(name), fa47Inputs[name]);
    }
    expect(tables()).toEqual(tablesOf(sample));
    expect(explain().title).toBe("");
    expect(blockedNote()).toBe(zh["ccs.privacy"]);
  });

  it.each([
    ["n3: T 60.5", { amortisationMonths: "60.5" }, "先修正“摊销期（月）”。"],
    ["n5: E 1e3", { costsToCome: "1e3" }, "先修正“估计将要发生的成本”。"],
    [
      "m 121 after an empty A2",
      { otherAcquisitionCost: "", elapsedMonths: "121" },
      "先修正“已摊销月数”。",
    ],
    [
      "P2 -1 before R 1e3",
      { otherFulfilmentCost: "-1", remainingConsideration: "1e3" },
      "先修正“其他履约支出”。",
    ],
  ] as const)("names the first marked field: %s", async (_case, change, reason) => {
    await changed(change);
    expectNoResult(reason);
  });

  it("names a cleared E (row i's field)", async () => {
    await changed({ costsToCome: "" });
    expectNoResult("还缺“估计将要发生的成本”，填完全部输入即显示结果。");
  });

  it("names the English label in English, in curly quotes", async () => {
    await open("", [], en);
    expect(explain(en).title).toBe(
      "\u201CIncremental cost of obtaining\u201D is missing; " +
        "fill in every input to see the result.",
    );
    fill(withFa47({ amortisationMonths: "60.5" }));
    expect(explain(en).title).toBe("Fix \u201CAmortisation period (months)\u201D first.");
    expect(issueOf("amortisationMonths")).toBe(en["ccs.issue.whole"]);
  });
});

describe("FAMA-96 contract costs keyboard and input modes", () => {
  it("Tab goes A1, A2, P1, P2, T, m, R, E, then 载入 FA-47, then ✦", async () => {
    await open();
    input("incrementalCost").focus();
    const reached = [document.activeElement];
    for (let step = 0; step < fields.length + 1; step += 1) reached.push(tab() ?? null);
    expect(reached).toEqual([...fields.map(input), sampleButton(), explain()]);
    expect(fields.join(" ")).toBe(
      "incrementalCost otherAcquisitionCost qualifyingFulfilmentCost otherFulfilmentCost " +
        "amortisationMonths elapsedMonths remainingConsideration costsToCome",
    );
  });

  it.each(decimalFields)("%s takes the decimal keyboard", async (name) => {
    await open();
    expect(decimalFields).toEqual([
      "incrementalCost",
      "otherAcquisitionCost",
      "qualifyingFulfilmentCost",
      "otherFulfilmentCost",
      "remainingConsideration",
      "costsToCome",
    ]);
    expect(input(name).getAttribute("inputmode")).toBe("decimal");
  });

  it.each(wholeFields)("%s takes the numeric keyboard", async (name) => {
    await open();
    expect(wholeFields).toEqual(["amortisationMonths", "elapsedMonths"]);
    expect(input(name).getAttribute("inputmode")).toBe("numeric");
  });

  it("Enter on 载入 FA-47 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("costsToCome").value).toBe(fa47Inputs.costsToCome);
    expect(tables()).toEqual(tablesOf(sample));
  });
});
