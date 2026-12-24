// FAMA-92 (D1347): the loyalty-points page's field rules — n1–n10 marked under their fields with no
// result and no whole-set rule, n2's spaces trimmed, " 0100000.5 " the canonical 100,000.50 and
// " 010000 " the count 10,000, 20 and 21 characters, the point counts' whole-number hint, the
// bounds, the reason naming the first empty or marked field in Tab order (D1280 ②) in Chinese and
// English; the Tab order of the eight fields, the keyboards and Enter on the sample.
import {
  type CustomerLoyaltyPointsField,
  customerLoyaltyPointsFieldRange,
  customerLoyaltyPointsFieldWhole,
  customerLoyaltyPointsFields as fields,
} from "@erp/core/contracts/customer-loyalty-points";
import {
  fa45Contrasts,
  fa45CustomerLoyaltyPoints as sample,
  fa45FieldErrors,
  fa45Inputs,
  withFa45,
} from "@erp/core/textbook";
import { afterEach, describe, expect, it } from "vitest";
import { customerLoyaltyPointsEn as en } from "../src/customer-loyalty-points/customer-loyalty-points-labels-en.ts";
import { customerLoyaltyPointsZh as zh } from "../src/customer-loyalty-points/customer-loyalty-points-labels.ts";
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
} from "./customer-loyalty-points-support.tsx";

afterEach(resetPage);

const invalidMarks = () => document.querySelectorAll("[aria-invalid='true']");
const fieldOf = (issue: string) => issue.split(" ")[0] as CustomerLoyaltyPointsField;
const wholeFields = fields.filter(customerLoyaltyPointsFieldWhole);
const decimalFields = fields.filter((name) => !customerLoyaltyPointsFieldWhole(name));

/** What the page says for an issue's field and code; `required` is never marked. */
function issueWords(issue: string) {
  const [field, code] = issue.split(" ") as [CustomerLoyaltyPointsField, string];
  if (code === "invalid")
    return zh[customerLoyaltyPointsFieldWhole(field) ? "clp.issue.whole" : "clp.issue.invalid"];
  const [min, max] = customerLoyaltyPointsFieldRange(field);
  return zh["clp.issue.range"]
    .replace("{min}", decimalText(min, "zh"))
    .replace("{max}", decimalText(max, "zh"));
}

/** The page with FA-45 and `change` typed in. */
async function changed(change: Partial<Record<CustomerLoyaltyPointsField, string>>) {
  await open();
  fill(withFa45(change));
}

describe("FAMA-92 loyalty-points field rules", () => {
  it.each(fa45FieldErrors.map((errors) => [errors.issues.join(", "), errors] as const))(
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

  it("n7, n9 and Q 1,000,000,000 state each field's own range", async () => {
    await changed({
      expectedRedemptionRate: "100.01",
      pointsGranted: "10000000",
      priorPointsRevenue: "1000000000",
    });
    expect(issueOf("expectedRedemptionRate")).toBe("须在 0.01 到 100.00 之间。");
    expect(issueOf("pointsGranted")).toBe("须在 1 到 9,999,999 之间。");
    expect(issueOf("priorPointsRevenue")).toBe("须在 0.00 到 999,999,999.99 之间。");
  });

  it("n2: three spaces are trimmed to nothing: 商品单独售价 is missing", async () => {
    await changed({ goodsStandalonePrice: "   " });
    expect(input("goodsStandalonePrice").value).toBe("");
    expect(invalidMarks()).toHaveLength(0);
    expectNoResult("还缺“商品单独售价”，填完全部输入即显示结果。");
  });

  it('" 0100000.5 " and " 010000 " are trimmed and valid: 100,000.50 and 10,000 points', async () => {
    await changed({ contractPrice: " 0100000.5 ", pointsGranted: " 010000 " });
    expect(input("contractPrice").value).toBe("0100000.5");
    expect(input("pointsGranted").value).toBe("010000");
    expect(invalidMarks()).toHaveLength(0);
    expect(tables()[0]?.[1][2]?.at(-1)).toBe("100,000.50");
  });

  it("20 characters are valid; 21 are invalid (n6)", async () => {
    await changed({ contractPrice: "100000.00".padStart(20, "0") });
    expect(invalidMarks()).toHaveLength(0);
    expect(tables()).toEqual(tablesOf(sample));
    fill(withFa45({ contractPrice: "100000.00".padStart(21, "0") }));
    expect(issueOf("contractPrice")).toBe(zh["clp.issue.invalid"]);
    expectNoResult(fixReason("contractPrice"));
  });

  it.each(["-0", "95%", "1e3", "-1", "100,000", "1.005"])("u %s is invalid", async (value) => {
    await changed({ pointValue: value });
    expect(issueOf("pointValue")).toBe(zh["clp.issue.invalid"]);
    expectNoResult(fixReason("pointValue"));
  });

  it.each(["10000.5", "5.0", "-1", "1e3", "10,000"])(
    "R %s is not a whole number: the whole-number hint",
    async (value) => {
      await changed({ pointsRedeemed: value });
      expect(issueOf("pointsRedeemed")).toBe("请输入整数，最多 20 个字符。");
      expectNoResult(fixReason("pointsRedeemed"));
    },
  );

  it("the bounds are in range: R 0, Q 0, r 100 and 0.01, u 99.99, P and N at most, and w", async () => {
    await changed({ pointsRedeemed: "0", expectedRedemptionRate: "100", pointValue: "99.99" });
    expect(invalidMarks()).toHaveLength(0);
    fill(withFa45({ expectedRedemptionRate: "0.01", contractPrice: "999999999.99" }));
    fill({ pointsGranted: "9999999" });
    expect(invalidMarks()).toHaveLength(0);
    expect(tables()).toHaveLength(2);
    fill(fa45Contrasts.w?.inputs ?? {});
    expect(invalidMarks()).toHaveLength(0);
    expect(tables()).toEqual(tablesOf(fa45Contrasts.w ?? sample));
  });
});

describe("FAMA-92 loyalty-points field reasons", () => {
  it("an empty page asks for every value, names 合同价款 and shows no result", async () => {
    await open();
    expect(invalidMarks()).toHaveLength(0);
    expectNoResult("还缺“合同价款”，填完全部输入即显示结果。");
  });

  it("names the first empty field in Tab order, then the next as each is filled", async () => {
    await open();
    for (const name of fields) {
      expectNoResult(missingReason(name));
      type(input(name), fa45Inputs[name]);
    }
    expect(tables()).toEqual(tablesOf(sample));
    expect(explain().title).toBe("");
    expect(blockedNote()).toBe(zh["clp.privacy"]);
  });

  it.each([
    ["n3: N 10000.5", { pointsGranted: "10000.5" }, "先修正“授予积分数”。"],
    ["n5: r 1e3", { expectedRedemptionRate: "1e3" }, "先修正“预计兑换率（%）”。"],
    [
      "E 0 after an empty P",
      { contractPrice: "", expectedTotalRedemption: "0" },
      "先修正“期末预计兑换积分总数”。",
    ],
    [
      "Sg -1 before Q 1e3",
      { goodsStandalonePrice: "-1", priorPointsRevenue: "1e3" },
      "先修正“商品单独售价”。",
    ],
  ] as const)("names the first marked field: %s", async (_case, change, reason) => {
    await changed(change);
    expectNoResult(reason);
  });

  it("names a cleared Q (row i's field)", async () => {
    await changed({ priorPointsRevenue: "" });
    expectNoResult("还缺“以前期间已确认的积分收入”，填完全部输入即显示结果。");
  });

  it("names the English label in English, in curly quotes", async () => {
    await open("", [], en);
    expect(explain(en).title).toBe(
      "\u201CContract price\u201D is missing; fill in every input to see the result.",
    );
    fill(withFa45({ pointsGranted: "10000.5" }));
    expect(explain(en).title).toBe("Fix \u201CPoints granted\u201D first.");
    expect(issueOf("pointsGranted")).toBe(en["clp.issue.whole"]);
  });
});

describe("FAMA-92 loyalty-points keyboard and input modes", () => {
  it("Tab goes P, Sg, N, u, r, R, E, Q, then 载入 FA-45, then ✦", async () => {
    await open();
    input("contractPrice").focus();
    const reached = [document.activeElement];
    for (let step = 0; step < fields.length + 1; step += 1) reached.push(tab() ?? null);
    expect(reached).toEqual([...fields.map(input), sampleButton(), explain()]);
    expect(fields.join(" ")).toBe(
      "contractPrice goodsStandalonePrice pointsGranted pointValue expectedRedemptionRate pointsRedeemed expectedTotalRedemption priorPointsRevenue",
    );
  });

  it.each(decimalFields)("%s takes the decimal keyboard", async (name) => {
    await open();
    expect(decimalFields).toHaveLength(5);
    expect(input(name).getAttribute("inputmode")).toBe("decimal");
  });

  it.each(wholeFields)("%s takes the numeric keyboard", async (name) => {
    await open();
    expect(wholeFields).toEqual(["pointsGranted", "pointsRedeemed", "expectedTotalRedemption"]);
    expect(input(name).getAttribute("inputmode")).toBe("numeric");
  });

  it("Enter on 载入 FA-45 fills the sample and keeps the focus on the button", async () => {
    await open();
    const load = sampleButton();
    load.focus();
    press("Enter");
    expect(document.activeElement).toBe(load);
    expect(input("priorPointsRevenue").value).toBe(fa45Inputs.priorPointsRevenue);
    expect(tables()).toEqual(tablesOf(sample));
  });
});
