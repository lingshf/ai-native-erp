// FAMA-88 (D1336): not a sale (case i) — the note line above two tables, 继续确认 and the
// two-line journal, word for word in Chinese and English; the asset at its carrying amount and the
// price as the financial liability; no sale table, row or figure left behind; the claims both
// `notSale`; r3s (R 750,000) legal; r1s still the first rule; and the choice back to 属于销售
// giving the sample's tables value for value (the round trip in the task's 往返).
import { fa43Contrasts, fa43Inputs, fa43SaleLeaseback, withFa43 } from "@erp/core/textbook";
import { afterEach, describe, expect, it } from "vitest";
import { saleLeasebackEn as en } from "../src/sale-leaseback/sale-leaseback-labels-en.ts";
import { saleLeasebackZh as zh } from "../src/sale-leaseback/sale-leaseback-labels.ts";
import {
  choose,
  claims,
  explain,
  fill,
  open,
  radio,
  resetPage,
  rules,
  tables,
  tablesOf,
  type Text,
  usable,
  wholeAssetRent,
} from "./sale-leaseback-support.tsx";

afterEach(resetPage);

const sample = { inputs: fa43Inputs, expected: fa43SaleLeaseback.expected };
const notSale = fa43Contrasts.notSale;
/** The note line above the two tables. */
const noteLine = () => document.querySelector(".slb-results-body > p.slb-note")?.textContent;
/** The results' text without the fixed scope notes, which describe both branches on purpose. */
function resultsWithoutScope() {
  const results = document.querySelector(".slb-results")?.cloneNode(true) as Element;
  results.querySelector(".slb-scope")?.remove();
  return results.textContent ?? "";
}

const expected = {
  zh: [
    [
      "继续确认",
      [
        ["资产账面价值（继续确认）", "3,000,000.00"],
        ["金融负债（收到的转让价款）", "5,400,000.00"],
      ],
    ],
    [
      "会计分录",
      [
        ["银行存款", "5,400,000.00", ""],
        ["长期应付款（金融负债）", "", "5,400,000.00"],
        ["合计", "5,400,000.00", "5,400,000.00"],
      ],
    ],
  ],
  en: [
    [
      "Asset kept",
      [
        ["Carrying amount of the asset (still recognised)", "3,000,000.00"],
        ["Financial liability (price received)", "5,400,000.00"],
      ],
    ],
    [
      "Journal entry",
      [
        ["Cash at bank", "5,400,000.00", ""],
        ["Long-term payable (financial liability)", "", "5,400,000.00"],
        ["Total", "5,400,000.00", "5,400,000.00"],
      ],
    ],
  ],
};

describe("FAMA-88 not a sale (i)", () => {
  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)(
    "shows 继续确认 and the two-line journal word for word in %s",
    async (language, t) => {
      await open("?sample=FA-43", [], t as Text);
      choose("notSale", t as Text);
      expect(radio("notSale", t as Text).checked).toBe(true);
      expect(tables()).toEqual(expected[language]);
      expect(tables()).toEqual(tablesOf(notSale, t as Text));
    },
  );

  it.each([
    ["zh", zh, "本次不计算租赁付款额现值与使用权资产。"],
    ["en", en, "No lease present value or right-of-use asset is computed."],
  ] as const)(
    "says in %s, above the tables, that no lease value is computed",
    async (_l, t, line) => {
      await open("?sample=FA-43", [], t as Text);
      expect(noteLine()).toBeUndefined();
      choose("notSale", t as Text);
      expect(noteLine()).toBe(line);
      const note = document.querySelector(".slb-results-body > p.slb-note") as Element;
      const first = document.querySelector(".slb-table") as Element;
      expect(note.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    },
  );

  it("leaves no sale table, row or figure behind, and says both notSale sentences", async () => {
    await open("?sample=FA-43");
    choose("notSale");
    const text = resultsWithoutScope();
    for (const gone of [
      "租回付款额现值",
      "使用权资产与利得",
      "7.7217",
      "3,706,432.77",
      "677,426.89",
    ])
      expect(text).not.toContain(gone);
    expect(claims()).toEqual([
      "转让不属于销售：继续确认该资产，账面价值 3,000,000.00 不变；收到的 5,400,000.00 确认为金融负债。",
      "不终止确认资产，不确认使用权资产，也不确认处置利得。",
    ]);
    expect(document.querySelectorAll(".slb-scope > li")).toHaveLength(6);
    expect(usable()).toBe(true);
  });

  it("back to 属于销售 gives the sample's tables value for value", async () => {
    await open("?sample=FA-43");
    choose("notSale");
    choose("sale");
    expect(tables()).toEqual(tablesOf(sample));
    expect(noteLine()).toBeUndefined();
  });

  it("r3s: R 750,000 is legal when not a sale; back to a sale it is r3 again", async () => {
    await open("?sample=FA-43");
    wholeAssetRent();
    expect(rules()).toEqual([zh["slb.rule.leaseback_whole_asset"]]);
    choose("notSale");
    expect(rules()).toEqual([]);
    expect(tables()).toEqual(tablesOf(fa43Contrasts.notSaleHighRent));
    choose("sale");
    expect(rules()).toEqual([zh["slb.rule.leaseback_whole_asset"]]);
    expect(explain().title).toBe(zh["slb.outOfScope"]);
  });

  it("r1s: fair value below the carrying amount stops the not-a-sale branch too", async () => {
    await open();
    fill(withFa43({ transfer: "notSale", fairValue: "2999999.99" }));
    expect(rules()).toEqual([zh["slb.rule.fair_value_below_carrying"]]);
    expect(tables()).toEqual([]);
  });

  it("still asks for R, n and r when not a sale, though they are not used", async () => {
    await open();
    fill(withFa43({ transfer: "notSale", term: "" }));
    expect(tables()).toEqual([]);
    expect(explain().title).toBe("还缺“租回期（年）”，填完全部输入即显示结果。");
  });
});
