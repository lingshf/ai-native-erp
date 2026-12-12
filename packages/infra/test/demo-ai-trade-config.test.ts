import type { TradeConfigContext } from "@erp/core/application";
import { aiInterpretLimits } from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { tradeConfigWords } from "../src/demo-ai-trade-config-words.ts";
import { tradeConfigContexts } from "./support/demo-answer-cases-trade-config.ts";
import { randomTradeConfig, seededRandom } from "./support/random-trade-config.ts";
import { answerBound } from "./support/trade-config-answer-bound.ts";
import { checkSavable } from "./support/trade-config-saved-row.ts";

// AI-31 (D1167 ③ ⑤) AC3, AC5: every claim follows from the row's data through
// `tradeConfigClaims`, each counterexample input leaves out the matching sentence, and every
// answer fits D990.
const c = tradeConfigContexts;
const languages = ["zh", "en"] as const;
const answers = (context: TradeConfigContext) =>
  languages.flatMap((language) =>
    [true, false].map((teaching) => demoInterpretAnswer({ ...context, language, teaching })),
  );
const zh = (context: TradeConfigContext) => demoInterpretAnswer({ ...context, teaching: false });
const en = (context: TradeConfigContext) =>
  demoInterpretAnswer({ ...context, language: "en", teaching: false });

describe("demoTradeConfig: order and wording every row shares", () => {
  it("what the row is → what it does when invoicing → its date range → its status", () => {
    const text = zh(c.vendor);
    const order = ["这是交易伙伴 V1", "AP 过账配置 PAY", "日期区间", "已停用"].map((part) =>
      text.indexOf(part),
    );
    expect(order.every((at) => at >= 0)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it("only an inactive row says so", () => {
    expect(zh(c.vendor)).toContain("已停用");
    expect(en(c.vendor)).toContain("It is inactive.");
    for (const context of Object.values(c).filter((row) => row.active))
      for (const text of answers(context)) expect(text).not.toMatch(/已停用|inactive/u);
  });

  it("no row claims to be in force now, nor anything about a referenced object", () => {
    const never =
      /目前生效|已失效|生效区间|已启用|存在|名称为|currently|in force|expired|exists|is active/u;
    for (const context of Object.values(c))
      for (const text of answers(context)) expect(text).not.toMatch(never);
    expect(zh(c.party)).toContain("付款条件引用编码 N30");
    expect(zh(c.party)).toContain("日期区间 2026年1月1日 至 2026年12月31日");
  });
});

describe("demoTradeConfig: parties and products", () => {
  it("a party names only the posting profiles its role has", () => {
    expect(zh(c.party)).toContain("作为供应商时，开票与付款按 AP 过账配置 PAY 记账");
    expect(zh(c.party)).toContain("作为客户时，开票与收款按 AR 过账配置 REC 记账");
    for (const text of answers(c.vendor)) expect(text).not.toMatch(/AR|作为客户|As a customer/u);
    for (const text of answers(c.customer)) expect(text).not.toMatch(/AP |作为供应商|As a vendor/u);
  });

  it("product dimensions win only when the row has default dimensions", () => {
    expect(zh(c.party)).toContain("开票时产品的默认维度覆盖伙伴的同名默认维度");
    expect(zh(c.stockProduct)).toContain("开票时产品的默认维度覆盖伙伴的同名默认维度");
    expect(en(c.party)).toContain("the product's default dimensions override the party's");
    for (const context of [c.vendor, c.product])
      for (const text of answers(context)) expect(text).not.toMatch(/覆盖|override/u);
  });

  it("a stock product says nothing about how its stock is costed", () => {
    for (const text of answers(c.stockProduct))
      expect(text).not.toMatch(/计价|出库|先进先出|加权|costed|costing|FIFO|weighted/u);
  });

  it("lists give the total and name codes only while they fit", () => {
    expect(zh(c.party)).toContain("允许 2 个税码（T13、T00），开票行只能选这些税码");
    expect(zh(c.party)).toContain("默认维度 1 个（DEPT=D01）");
    expect(zh(c.widestParty)).toMatch(/允许 100 个税码（T\d{39} 等 99 项），开票行只能选这些税码/u);
    expect(zh(c.widestParty)).toMatch(/默认维度 32 个（K\d{18}=V\d{19} 等 31 项）。/u);
    expect(en(c.widestProduct)).toMatch(/only its 100 tax codes \(T\d{39} and 99 more\)\. /u);
    const tooWide = { ...c.party, allowedTaxCodes: ["T".repeat(41)], omittedTaxCodes: 0 };
    expect(zh(tooWide)).toContain("允许 1 个税码，开票行只能选这些税码");
    expect(en(c.product)).toContain("Invoice lines may pick only its 1 tax code (T06).");
  });
});

describe("demoTradeConfig: payment terms", () => {
  const partPaidThenSettled = "先部分付款、之后再结清余额的，余额核销不享折扣";
  const neverSettledOnly = "只有此前未核销过的发票在一次核销中结清全额时才可享折扣";
  const tooBroad = /付清即享|结清余额也享|结清即可享|只要一次付清余额/u;

  it("the due date and the offer: invoices only, on the net of the part settled", () => {
    const text = zh(c.terms);
    expect(text).toContain("到期日 = 单据日 + 30 天");
    expect(text).toContain(
      "发票在单据日起 10 天内（含第 10 天）核销时，可选择按本次核销部分的不含税金额享 2% 折扣；贷项等其他单据不享",
    );
    expect(en(c.terms)).toContain("credit notes and other documents never do");
  });

  // §4: 2 %, allowPartialDiscount false; part-paid first, the balance settled within the window.
  // Posting refuses that second takeDiscount (trade-settlement-allocation.ts:98–103); see
  // trade-documents.test.ts "without partial discounts, settling a part-paid invoice's balance…".
  it("whole settlements only: a part-paid invoice settled later gets no discount", () => {
    for (const text of answers(c.terms).slice(0, 2)) {
      expect(text).toContain(neverSettledOnly);
      expect(text).toContain(partPaidThenSettled);
      expect(text).not.toMatch(tooBroad);
    }
    for (const text of answers(c.terms).slice(2)) {
      expect(text).toContain("an invoice part-paid first and settled later gets no discount");
      expect(text).not.toMatch(/settling the balance (?:earns|takes|gets) the discount/u);
    }
    expect(zh(c.terms)).not.toContain("本次核销部分也可享折扣");
  });

  it("partial discounts allowed: the part settled may take it too", () => {
    expect(zh(c.partialTerms)).toContain("发票部分核销时，本次核销部分也可享折扣");
    expect(zh(c.partialTerms)).not.toContain(neverSettledOnly);
    expect(zh(c.partialTerms)).not.toContain(partPaidThenSettled);
  });

  it("a 0 % rate: no discount, no window, and no discount teaching", () => {
    for (const text of answers(c.plainTerms).slice(0, 2)) {
      expect(text).toContain("没有现金折扣");
      expect(text).not.toMatch(/天内|享/u);
    }
    for (const text of answers(c.plainTerms).slice(2)) {
      expect(text).toContain("These terms give no cash discount.");
      expect(text).not.toMatch(/within|may take|part settled/u);
    }
  });
});

describe("demoTradeConfig: profiles and tax codes", () => {
  it("a posting profile names its four accounts by code", () => {
    expect(zh(c.profile)).toContain(
      "开票记入控制科目 2202，预付或预收款记入 1123，核销时的收付款走现金科目 1002，现金折扣记入 6603",
    );
  });

  it("only zero-rated and exempt codes say every rate is 0", () => {
    expect(zh(c.exemptTax)).toContain("这是零税率 / 免税税码，各段税率都是 0");
    expect(en(c.exemptTax)).toContain("every rate is 0");
    for (const text of answers(c.tax)) expect(text).not.toMatch(/各段税率都是 0|every rate is 0/u);
  });

  it("partly deductible tax goes to expense on purchases only; 100 % is fully deductible", () => {
    expect(zh(c.tax)).toContain("采购时只有 60% 可抵扣，其余计入费用（采购成本）");
    expect(en(c.tax)).toContain("On purchases only 60% of the tax is deductible");
    for (const text of answers(c.fullTax)) {
      expect(text).toMatch(/全额可抵扣|fully deductible/u);
      expect(text).not.toMatch(/只有|only/u);
    }
    for (const context of Object.values(c))
      for (const text of answers(context))
        expect(text).not.toMatch(/销售也有不可抵扣部分|sales (?:also )?have a non-deductible/iu);
  });

  it("rates are listed by segment with their dates in words", () => {
    expect(zh(c.tax)).toContain("共 2 段税率（2026年1月1日 至 2026年6月30日 为 13%");
    expect(en(c.widestTax)).toContain(
      "It has 100 rate segments (Dec 31, 1900 to Jan 1, 1901: 100.000000% and 99 more).",
    );
  });
});

describe("demoTradeConfig: D990", () => {
  it("every sample is a row the domain accepts, and then fits", () => {
    for (const [name, context] of Object.entries(c)) {
      expect(() => checkSavable(context), name).not.toThrow();
      for (const text of answers(context))
        expect(text.length, name).toBeLessThanOrEqual(aiInterpretLimits.answer);
    }
    const overlapping = [...c.widestTax.rates, c.widestTax.rates[0]];
    for (const invalid of [
      { ...c.widestWholeTerms, discountPercent: "100.000001" },
      { ...c.widestTax, rates: overlapping },
      { ...c.widestTax, rates: [{ ...c.widestTax.rates[0], from: "1900-12-30" }] },
    ])
      expect(() => checkSavable(invalid)).toThrow(
        expect.objectContaining({ code: "INVALID_INPUT" }),
      );
  });

  it("a conservative bound fits: every slot at its schema-widest at once", () => {
    for (const language of languages) {
      const { rule, shared, principles } = answerBound(tradeConfigWords[language]);
      for (const [kind, length] of Object.entries(rule))
        expect(shared + length + principles, `${language} ${kind}`).toBeLessThanOrEqual(
          aiInterpretLimits.answer,
        );
    }
  });

  it("500 seeded random rows the domain accepts fit in both languages, teaching on and off", () => {
    const seed = 3110;
    const next = seededRandom(seed);
    for (let i = 0; i < 500; i++) {
      const context = randomTradeConfig(next, i);
      const where = `seed ${seed}, row ${i}: ${JSON.stringify(context)}`;
      expect(() => checkSavable(context), where).not.toThrow();
      for (const text of answers(context))
        expect(text.length, where).toBeLessThanOrEqual(aiInterpretLimits.answer);
    }
  });
});
