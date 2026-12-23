// FAMA-88 (D1336): the sale-and-leaseback page's field rules — n1–n8 and the other field errors
// marked under their fields with no result and no whole-set rule, n9's spaces trimmed, FV at
// 20/21 characters, CA 0 in range, P 5400000.0 and 05400000 and n 010 (a′), the reason naming the
// first empty or marked field in Tab order (D1280 ②) in Chinese and English, and the input modes
// and Enter on the sample. The choice's Tab stop and arrow keys are in -transfer.
import {
  type SaleLeasebackNumberField,
  saleLeasebackFieldRange,
  saleLeasebackNumberFields as fields,
} from "@erp/core/contracts/sale-leaseback";
import {
  fa43Contrasts,
  fa43FieldErrors,
  fa43Inputs,
  fa43SaleLeaseback,
  withFa43,
} from "@erp/core/textbook";
import { afterEach, describe, expect, it } from "vitest";
import { saleLeasebackEn as en } from "../src/sale-leaseback/sale-leaseback-labels-en.ts";
import { saleLeasebackZh as zh } from "../src/sale-leaseback/sale-leaseback-labels.ts";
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
  tables,
  tablesOf,
  type,
} from "./sale-leaseback-support.tsx";

afterEach(resetPage);

const sample = { inputs: fa43Inputs, expected: fa43SaleLeaseback.expected };
const invalidMarks = () => document.querySelectorAll("[aria-invalid='true']");
const fieldOf = (issue: string) => issue.split(" ")[0] as SaleLeasebackNumberField;

/** What the page says for an issue's field and code; `required` is never marked. */
function issueWords(issue: string) {
  const [field, code] = issue.split(" ") as [SaleLeasebackNumberField, string];
  if (code === "invalid") return zh["slb.issue.invalid"];
  const [min, max] = saleLeasebackFieldRange(field);
  return zh["slb.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));
}

/** The page with FA-43 and `change` typed in. */
async function changed(change: Partial<Record<SaleLeasebackNumberField, string>>) {
  await open();
  fill(withFa43(change));
}

describe("FAMA-88 sale-and-leaseback field rules", () => {
  it.each(fa43FieldErrors.map((errors) => [errors.issues.join(", "), errors] as const))(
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
      // R 750,000 with r empty: with a field problem the whole-set rule is not judged.
      expect(rules()).toEqual([]);
      const first = fieldOf(marked[0] ?? errors.issues[0] ?? "");
      expectNoResult(marked.length > 0 ? fixReason(first) : missingReason(first));
    },
  );

  it("n1 and n3 state the term's and the rate's own ranges", async () => {
    await changed({ term: "0", discountRate: "0" });
    expect(issueOf("term")).toBe("须在 1 到 30 之间。");
    expect(issueOf("discountRate")).toBe("须在 0.01 到 99.99 之间。");
  });

  it("n9: R with spaces around it is trimmed and calculated as 480,000.00", async () => {
    await changed({ annualRent: " 480000.00 " });
    expect(input("annualRent").value).toBe("480000.00");
    expect(invalidMarks()).toHaveLength(0);
    expect(tables()).toEqual(tablesOf(sample));
  });

  it("n8: FV of exactly 20 characters is valid; 21 are invalid", async () => {
    await changed({ fairValue: "5000000.00".padStart(20, "0") });
    expect(invalidMarks()).toHaveLength(0);
    expect(tables()).toEqual(tablesOf(sample));
    fill(withFa43({ fairValue: "5000000.00".padStart(21, "0") }));
    expect(issueOf("fairValue")).toBe(zh["slb.issue.invalid"]);
    expectNoResult(fixReason("fairValue"));
  });

  it.each([
    ["P 5400000.0", { price: "5400000.0" }],
    ["P 05400000", { price: "05400000" }],
    ["P 5400000", { price: "5400000" }],
    ["n 010", { term: "010" }],
  ] as const)("%s is the sample's value (a′)", async (_case, change) => {
    await changed(change);
    expect(invalidMarks()).toHaveLength(0);
    expect(tables()).toEqual(tablesOf(sample));
  });

  it("CA 0 is in range (j): a fully depreciated asset", async () => {
    await changed({ carryingAmount: "0" });
    expect(invalidMarks()).toHaveLength(0);
    expect(tables()).toEqual(tablesOf(fa43Contrasts.zeroCarrying));
  });

  it("n 30 and r 99.99 are in range; n 31 is not", async () => {
    await changed({ term: "30", discountRate: "99.99" });
    expect(invalidMarks()).toHaveLength(0);
    fill(withFa43({ term: "31" }));
    expect(issueOf("term")).toBe("须在 1 到 30 之间。");
  });
});

describe("FAMA-88 sale-and-leaseback field reasons", () => {
  it("an empty page asks for every value, names 资产账面价值 and shows no result", async () => {
    await open();
    for (const name of fields) expect(input(name).value).toBe("");
    expect(invalidMarks()).toHaveLength(0);
    expectNoResult(missingReason("carryingAmount"));
    expect(explain().title).toBe("还缺“资产账面价值”，填完全部输入即显示结果。");
  });

  it("names the first empty field in Tab order, then the next as each is filled", async () => {
    await open();
    for (const name of fields) {
      expectNoResult(missingReason(name));
      type(input(name), fa43Inputs[name]);
    }
    expect(tables()).toEqual(tablesOf(sample));
    expect(explain().title).toBe("");
    expect(blockedNote()).toBe(zh["slb.privacy"]);
  });

  it.each([
    ["an empty field before it", { carryingAmount: "", term: "2.5" }, "term"],
    ["a later marked field", { fairValue: "", price: "1.005", discountRate: "1e3" }, "price"],
  ] as const)("names the first marked field despite %s", async (_case, change, field) => {
    await changed(change);
    expectNoResult(fixReason(field));
  });

  it("names R when it is cleared (n7) and P when it is 5,400,000 (n6)", async () => {
    await changed({ annualRent: "" });
    expectNoResult("还缺“年租金（每年年末支付）”，填完全部输入即显示结果。");
    fill(withFa43({ price: "5,400,000" }));
    expectNoResult("先修正“转让价格”。");
  });

  it("names the English label in English, in curly quotes", async () => {
    await open("", [], en);
    expect(explain(en).title).toBe(
      "\u201CCarrying amount of the asset\u201D is missing; fill in every input to see the result.",
    );
    fill(withFa43({ price: "5,400,000" }), en);
    expect(explain(en).title).toBe("Fix \u201CSale price\u201D first.");
  });
});

describe("FAMA-88 sale-and-leaseback input modes and the sample", () => {
  it.each(fields)("%s takes the keyboard its value needs", async (name) => {
    await open();
    expect(input(name).getAttribute("inputmode")).toBe(name === "term" ? "numeric" : "decimal");
  });

  it("Enter on 载入 FA-43 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("discountRate").value).toBe(fa43Inputs.discountRate);
    expect(tables()).toEqual(tablesOf(sample));
  });
});
