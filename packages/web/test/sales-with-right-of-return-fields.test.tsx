// FAMA-94 (D1352): the right-of-return page's field rules — n1–n10 marked under their fields with
// no result and no whole-set rule, n2's spaces trimmed, " 0500.5 " the canonical 500.50 and
// " 05000 " the count 5,000, 20 and 21 characters, the unit counts' whole-number hint, the bounds,
// the reason naming the first empty or marked field in Tab order (D1280 ②) in Chinese and
// English; the Tab order of the six fields, the keyboards and Enter on the sample.
import {
  type SalesWithRightOfReturnField,
  salesWithRightOfReturnFields as fields,
  salesWithRightOfReturnFieldRange,
  salesWithRightOfReturnFieldWhole,
} from "@erp/core/contracts/sales-with-right-of-return";
import {
  fa46Contrasts,
  fa46FieldErrors,
  fa46Inputs,
  fa46SalesWithRightOfReturn as sample,
  withFa46,
} from "@erp/core/textbook";
import { afterEach, describe, expect, it } from "vitest";
import { decimalText } from "../src/management/page-text.ts";
import { salesWithRightOfReturnEn as en } from "../src/sales-with-right-of-return/sales-with-right-of-return-labels-en.ts";
import { salesWithRightOfReturnZh as zh } from "../src/sales-with-right-of-return/sales-with-right-of-return-labels.ts";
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
} from "./sales-with-right-of-return-support.tsx";

afterEach(resetPage);

const invalidMarks = () => document.querySelectorAll("[aria-invalid='true']");
const fieldOf = (issue: string) => issue.split(" ")[0] as SalesWithRightOfReturnField;
const wholeFields = fields.filter(salesWithRightOfReturnFieldWhole);
const decimalFields = fields.filter((name) => !salesWithRightOfReturnFieldWhole(name));

/** What the page says for an issue's field and code; `required` is never marked. */
function issueWords(issue: string) {
  const [field, code] = issue.split(" ") as [SalesWithRightOfReturnField, string];
  if (code === "invalid")
    return zh[salesWithRightOfReturnFieldWhole(field) ? "swr.issue.whole" : "swr.issue.invalid"];
  const [min, max] = salesWithRightOfReturnFieldRange(field);
  return zh["swr.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));
}

/** The page with FA-46 and `change` typed in. */
async function changed(change: Partial<Record<SalesWithRightOfReturnField, string>>) {
  await open();
  fill(withFa46(change));
}

describe("FAMA-94 right-of-return field rules", () => {
  it.each(fa46FieldErrors.map((errors) => [errors.issues.join(", "), errors] as const))(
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

  it("n7, n8, n9 and n10 state each field's own range", async () => {
    await changed({
      revisedReturnRate: "100.01",
      quantitySold: "0",
      unitsReturned: "100000",
      unitPrice: "0",
    });
    expect(issueOf("revisedReturnRate")).toBe("须在 0.00 到 100.00 之间。");
    expect(issueOf("quantitySold")).toBe("须在 1 到 99,999 之间。");
    expect(issueOf("unitsReturned")).toBe("须在 0 到 99,999 之间。");
    expect(issueOf("unitPrice")).toBe("须在 0.01 到 9,999.99 之间。");
  });

  it("n2: three spaces are trimmed to nothing: 单位售价 is missing", async () => {
    await changed({ unitPrice: "   " });
    expect(input("unitPrice").value).toBe("");
    expect(invalidMarks()).toHaveLength(0);
    expectNoResult("还缺“单位售价”，填完全部输入即显示结果。");
  });

  it('" 0500.5 " and " 05000 " are trimmed and valid: 500.50 a unit and 5,000 units', async () => {
    await changed({ unitPrice: " 0500.5 ", quantitySold: " 05000 " });
    expect(input("unitPrice").value).toBe("0500.5");
    expect(input("quantitySold").value).toBe("05000");
    expect(invalidMarks()).toHaveLength(0);
    expect(tables()[1]?.[1][0]?.[1]).toBe("2,002,000.00");
  });

  it("20 characters are valid; 21 are invalid (n6)", async () => {
    await changed({ unitPrice: "500.00".padStart(20, "0") });
    expect(invalidMarks()).toHaveLength(0);
    expect(tables()).toEqual(tablesOf(sample));
    fill(withFa46({ unitPrice: "500.00".padStart(21, "0") }));
    expect(issueOf("unitPrice")).toBe(zh["swr.issue.invalid"]);
    expectNoResult(fixReason("unitPrice"));
  });

  it.each(["-0", "95%", "1e3", "-1", "5,00", "400.005"])("c %s is invalid", async (value) => {
    await changed({ unitCost: value });
    expect(issueOf("unitCost")).toBe(zh["swr.issue.invalid"]);
    expectNoResult(fixReason("unitCost"));
  });

  it.each(["600.5", "600.0", "-1", "1e3", "6,00"])(
    "k %s is not a whole number: the whole-number hint",
    async (value) => {
      await changed({ unitsReturned: value });
      expect(issueOf("unitsReturned")).toBe("请输入整数，最多 20 个字符。");
      expectNoResult(fixReason("unitsReturned"));
    },
  );

  it("the bounds are in range: k 0, r0 and r1 0 and 100, n 1, p and c at most, and w", async () => {
    await changed({ unitsReturned: "0", expectedReturnRate: "100", revisedReturnRate: "0" });
    expect(invalidMarks()).toHaveLength(0);
    fill(withFa46({ expectedReturnRate: "0", revisedReturnRate: "100", unitPrice: "9999.99" }));
    fill({ quantitySold: "1", unitsReturned: "1", unitCost: "9999.99" });
    expect(invalidMarks()).toHaveLength(0);
    expect(tables()).toHaveLength(2);
    fill(fa46Contrasts.w?.inputs ?? {});
    expect(invalidMarks()).toHaveLength(0);
    expect(tables()).toEqual(tablesOf(fa46Contrasts.w ?? sample));
  });
});

describe("FAMA-94 right-of-return field reasons", () => {
  it("an empty page asks for every value, names 销售数量（件） and shows no result", async () => {
    await open();
    expect(invalidMarks()).toHaveLength(0);
    expectNoResult("还缺“销售数量（件）”，填完全部输入即显示结果。");
  });

  it("names the first empty field in Tab order, then the next as each is filled", async () => {
    await open();
    for (const name of fields) {
      expectNoResult(missingReason(name));
      type(input(name), fa46Inputs[name]);
    }
    expect(tables()).toEqual(tablesOf(sample));
    expect(explain().title).toBe("");
    expect(blockedNote()).toBe(zh["swr.privacy"]);
  });

  it.each([
    ["n3: n 5000.5", { quantitySold: "5000.5" }, "先修正“销售数量（件）”。"],
    ["n5: r0 1e3", { expectedReturnRate: "1e3" }, "先修正“销售时预计退货率（%）”。"],
    [
      "r1 100.01 after an empty p",
      { unitPrice: "", revisedReturnRate: "100.01" },
      "先修正“资产负债表日退货率（%）”。",
    ],
    ["c -1 before k 1e3", { unitCost: "-1", unitsReturned: "1e3" }, "先修正“单位成本”。"],
  ] as const)("names the first marked field: %s", async (_case, change, reason) => {
    await changed(change);
    expectNoResult(reason);
  });

  it("names a cleared k (row i's field)", async () => {
    await changed({ unitsReturned: "" });
    expectNoResult("还缺“退货期满实际退货数量（件）”，填完全部输入即显示结果。");
  });

  it("names the English label in English, in curly quotes", async () => {
    await open("", [], en);
    expect(explain(en).title).toBe(
      "\u201CUnits sold\u201D is missing; fill in every input to see the result.",
    );
    fill(withFa46({ quantitySold: "5000.5" }));
    expect(explain(en).title).toBe("Fix \u201CUnits sold\u201D first.");
    expect(issueOf("quantitySold")).toBe(en["swr.issue.whole"]);
  });
});

describe("FAMA-94 right-of-return keyboard and input modes", () => {
  it("Tab goes n, p, c, r0, r1, k, then 载入 FA-46, then ✦", async () => {
    await open();
    input("quantitySold").focus();
    const reached = [document.activeElement];
    for (let step = 0; step < fields.length + 1; step += 1) reached.push(tab() ?? null);
    expect(reached).toEqual([...fields.map(input), sampleButton(), explain()]);
    expect(fields.join(" ")).toBe(
      "quantitySold unitPrice unitCost expectedReturnRate revisedReturnRate unitsReturned",
    );
  });

  it.each(decimalFields)("%s takes the decimal keyboard", async (name) => {
    await open();
    expect(decimalFields).toEqual([
      "unitPrice",
      "unitCost",
      "expectedReturnRate",
      "revisedReturnRate",
    ]);
    expect(input(name).getAttribute("inputmode")).toBe("decimal");
  });

  it.each(wholeFields)("%s takes the numeric keyboard", async (name) => {
    await open();
    expect(wholeFields).toEqual(["quantitySold", "unitsReturned"]);
    expect(input(name).getAttribute("inputmode")).toBe("numeric");
  });

  it("Enter on 载入 FA-46 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("unitsReturned").value).toBe(fa46Inputs.unitsReturned);
    expect(tables()).toEqual(tablesOf(sample));
  });
});
