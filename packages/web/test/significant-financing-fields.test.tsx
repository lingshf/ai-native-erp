// FAMA-98 (D1364): the significant financing page's field rules — n1–n12 marked under their fields
// with no result, n2's spaces trimmed, " 01210000 " and " 02 " valid, 20 and 21 characters, the
// interval's whole-number hint, the bounds, the reason naming the first empty or marked number in
// Tab order (D1280 ②) in Chinese and English; the keyboards and Enter on the sample. n13 and n14
// (an unknown or empty timing) cannot be typed: the radios always hold one of the two values.
import {
  type SignificantFinancingNumberField,
  significantFinancingFieldRange,
  significantFinancingFieldWhole,
  significantFinancingNumberFields as fields,
} from "@erp/core/contracts/significant-financing";
import {
  fa48Contrasts,
  fa48FieldErrors,
  fa48Inputs,
  fa48SignificantFinancing as sample,
  withFa48,
} from "@erp/core/textbook";
import { afterEach, describe, expect, it } from "vitest";
import { decimalText } from "../src/management/page-text.ts";
import { significantFinancingEn as en } from "../src/significant-financing/significant-financing-labels-en.ts";
import { significantFinancingZh as zh } from "../src/significant-financing/significant-financing-labels.ts";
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
  sampleButton,
  tables,
  tablesOf,
  type,
} from "./significant-financing-support.tsx";

afterEach(resetPage);

const invalidMarks = () => document.querySelectorAll("[aria-invalid='true']");
const fieldOf = (issue: string) => issue.split(" ")[0] as SignificantFinancingNumberField;
const typable = fa48FieldErrors.filter(({ issues }) => !issues.some((i) => i.startsWith("timing")));

/** What the page says for an issue's field and code; `required` is never marked. */
function issueWords(issue: string) {
  const [field, code] = issue.split(" ") as [SignificantFinancingNumberField, string];
  if (code === "invalid")
    return zh[significantFinancingFieldWhole(field) ? "sfc.issue.whole" : "sfc.issue.invalid"];
  const [min, max] = significantFinancingFieldRange(field);
  return zh["sfc.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));
}

/** The page with FA-48 and `change` typed in. */
async function changed(change: Partial<Record<SignificantFinancingNumberField, string>>) {
  await open();
  fill(withFa48(change));
}

describe("FAMA-98 significant financing field rules", () => {
  it.each(typable.map((errors) => [errors.issues.join(", "), errors] as const))(
    "%s: the issue is marked under its field at once; no result",
    async (_n, errors) => {
      await open();
      fill(errors.inputs);
      const marked = errors.issues.filter((issue) => !issue.endsWith(" required"));
      for (const issue of marked) {
        expect(issueOf(fieldOf(issue)), issue).toBe(issueWords(issue));
        expect(input(fieldOf(issue)).getAttribute("aria-invalid")).toBe("true");
      }
      expect(invalidMarks()).toHaveLength(marked.length);
      const first = fieldOf(marked[0] ?? errors.issues[0] ?? "");
      expectNoResult(marked.length > 0 ? fixReason(first) : missingReason(first));
    },
  );

  it("n1–n12 are every typable case; n13 and n14 are the timing's", () => {
    expect(typable).toHaveLength(12);
    expect(fa48FieldErrors.slice(12).map(({ issues }) => issues)).toEqual([
      ["timing invalid"],
      ["timing required"],
    ]);
  });

  it("n4, n5 and n9 state each field's own range", async () => {
    await changed({ consideration: "0", years: "11", discountRate: "30.01" });
    expect(issueOf("consideration")).toBe("须在 0.01 到 9,999,999.99 之间。");
    expect(issueOf("years")).toBe("须在 1 到 10 之间。");
    expect(issueOf("discountRate")).toBe("须在 0.00 到 30.00 之间。");
  });

  it("n2: three spaces are trimmed to nothing: 间隔年数 is missing", async () => {
    await changed({ years: "   " });
    expect(input("years").value).toBe("");
    expect(invalidMarks()).toHaveLength(0);
    expectNoResult("还缺“间隔年数”，填完全部输入即显示结果。");
  });

  it('" 01210000 ", " 02 " and " 10.00 " are trimmed and valid: the sample', async () => {
    await changed({ consideration: " 01210000 ", years: " 02 ", discountRate: " 10.00 " });
    expect(input("consideration").value).toBe("01210000");
    expect(input("years").value).toBe("02");
    expect(input("discountRate").value).toBe("10.00");
    expect(invalidMarks()).toHaveLength(0);
    expect(tables()).toEqual(tablesOf(sample));
  });

  it("20 characters are valid; 21 are invalid (n11)", async () => {
    await changed({ consideration: "1210000.00".padStart(20, "0") });
    expect(invalidMarks()).toHaveLength(0);
    expect(tables()).toEqual(tablesOf(sample));
    fill(withFa48({ consideration: "1210000.00".padStart(21, "0") }));
    expect(issueOf("consideration")).toBe(zh["sfc.issue.invalid"]);
    expectNoResult(fixReason("consideration"));
  });
});

describe("FAMA-98 significant financing invalid values and bounds", () => {
  it.each(["-0", "10%", "1e1", "-1", "1,0", "10.005"])("r %s is invalid", async (value) => {
    await changed({ discountRate: value });
    expect(issueOf("discountRate")).toBe(zh["sfc.issue.invalid"]);
    expectNoResult(fixReason("discountRate"));
  });

  it.each(["2.5", "2.0", "-1", "1e1", "1,2"])(
    "n %s is not a whole number: the hint",
    async (value) => {
      await changed({});
      type(input("years"), value);
      expect(issueOf("years")).toBe("请输入整数，最多 20 个字符。");
      expectNoResult(fixReason("years"));
    },
  );

  it("the bounds are in range: K 0.01 to at most, n 1 to 10, r 0 to 30, w and w′", async () => {
    await changed({ consideration: "0.01", years: "1", discountRate: "0" });
    expect(invalidMarks()).toHaveLength(0);
    expect(tables()).toHaveLength(1);
    fill({ consideration: "9999999.99", years: "10", discountRate: "30" });
    expect(invalidMarks()).toHaveLength(0);
    expect(tables()).toEqual(tablesOf(fa48Contrasts["w′"] ?? sample));
    fill(fa48Contrasts.w?.inputs ?? {});
    expect(invalidMarks()).toHaveLength(0);
    expect(tables()).toEqual(tablesOf(fa48Contrasts.w ?? sample));
  });
});

describe("FAMA-98 significant financing field reasons", () => {
  it("an empty page asks for every number, names 合同对价 and shows no result", async () => {
    await open();
    expect(invalidMarks()).toHaveLength(0);
    expectNoResult("还缺“合同对价”，填完全部输入即显示结果。");
  });

  it("names the first empty number in Tab order, then the next as each is filled", async () => {
    await open();
    for (const name of fields) {
      expectNoResult(missingReason(name));
      type(input(name), fa48Inputs[name]);
    }
    expect(tables()).toEqual(tablesOf(sample));
    expect(explain().title).toBe("");
    expect(blockedNote()).toBe(zh["sfc.privacy"]);
  });

  it.each([
    ["n3: n 2.5", { years: "2.5" }, "先修正“间隔年数”。"],
    ["n7: K 1e3", { consideration: "1e3" }, "先修正“合同对价”。"],
    [
      "r 30.01 after an empty K",
      { consideration: "", discountRate: "30.01" },
      "先修正“折现率（%）”。",
    ],
    ["n 0 before r 10%", { years: "0", discountRate: "10%" }, "先修正“间隔年数”。"],
  ] as const)("names the first marked number: %s", async (_case, change, reason) => {
    await changed(change);
    expectNoResult(reason);
  });

  it("names a cleared K (row i's field)", async () => {
    await changed({ consideration: "" });
    expectNoResult("还缺“合同对价”，填完全部输入即显示结果。");
  });

  it("names the English label in English, in curly quotes", async () => {
    await open("", [], en);
    expect(explain(en).title).toBe(
      "\u201CContract consideration\u201D is missing; fill in every input to see the result.",
    );
    fill(withFa48({ years: "2.5" }), en);
    expect(explain(en).title).toBe("Fix \u201CInterval (years)\u201D first.");
    expect(issueOf("years")).toBe(en["sfc.issue.whole"]);
  });
});

describe("FAMA-98 significant financing keyboards", () => {
  it("n takes the numeric keyboard; K and r the decimal one", async () => {
    await open();
    expect(fields.map((name) => input(name).getAttribute("inputmode"))).toEqual([
      "decimal",
      "numeric",
      "decimal",
    ]);
    expect(fields.filter(significantFinancingFieldWhole)).toEqual(["years"]);
  });

  it("Enter on 载入 FA-48 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("discountRate").value).toBe(fa48Inputs.discountRate);
    expect(tables()).toEqual(tablesOf(sample));
  });
});
