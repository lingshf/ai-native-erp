import type { AiInterpretContext } from "@erp/core/application";
import { calculateConsolidationElimination } from "@erp/core/application";
import {
  fa13ConsolidationElimination as fa13,
  fa13Contrasts,
  fa13Refusals,
  fa13Widest,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoConsolidationElimination } from "../src/demo-ai-consolidation-elimination.ts";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";

// FAMA-31 (D1046) AC 5: the demo answer quotes the context's own figures in both languages.
type Inputs = Parameters<typeof calculateConsolidationElimination>[0];
const answer = (inputs: Inputs) =>
  demoConsolidationElimination({ inputs, result: calculateConsolidationElimination(inputs) });
const context = (
  inputs: Inputs,
  teaching: boolean,
  language: "zh" | "en" = "zh",
): AiInterpretContext => ({
  scope: "consolidationElimination",
  teaching,
  language,
  inputs,
  result: calculateConsolidationElimination(inputs),
});
const both = (inputs: Inputs) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => demoInterpretAnswer(context(inputs, teaching, language))),
  );
const SAMPLE_FIGURES = ["1000000.00", "2200000.00", "4380000.00", "4080000.00", "120000.00"];

describe("demoConsolidationElimination", () => {
  it("quotes goodwill, the ending NCI, both net incomes and the unrealized profit, zh and en", () => {
    const { zh, en } = answer(fa13.inputs);
    for (const { text } of [zh, en])
      for (const figure of SAMPLE_FIGURES) expect(text).toContain(figure);
    expect(zh.text).toMatch(/^演示解读/u);
    expect(zh.text).toContain("底稿先调为权益法");
    expect(zh.text).toContain("内部销售整笔抵销");
    expect(zh.text).toContain("全部由母公司承担");
    expect(en.text).toContain("first moves to the equity method");
    expect(en.text).toContain("eliminated in full");
    expect(en.text).toContain("borne in full by the parent");
  });

  // Review of #794: "100" and "100.0" are the same valid ownership as "100.00".
  it.each(["100.00", "100.0", "100"])(
    "never names a non-controlling interest when wholly owned (case 1), ownership %s",
    (ownershipPercent) => {
      const inputs = { ...fa13Contrasts.whollyOwned.inputs, ownershipPercent };
      for (const text of both(inputs)) {
        expect(text).not.toContain("少数股东");
        expect(text).not.toMatch(/non-controlling/iu);
      }
      expect(answer(inputs).zh.text).toContain("全部归属于母公司");
      expect(answer(inputs).en.text).toContain("all the parent's");
    },
  );

  // AUDIT-11 (D1160, FA13-7): the demo reads `consolidationWhollyOwned`, its sentences unchanged.
  it("answers every spelling of 100 % alike and keeps the split at 99.99 %", () => {
    const wholly = fa13Contrasts.whollyOwned.inputs;
    const spelled = (ownershipPercent: string) => answer({ ...wholly, ownershipPercent });
    expect(spelled("100")).toEqual(spelled("100.00"));
    expect(spelled("100.0")).toEqual(spelled("100.00"));
    const below = spelled("99.99");
    expect(below.zh.text).toContain("其中归属于母公司");
    expect(below.zh.principles).toContain("少数股东权益");
    expect(below.en.text).toContain("attributable to the parent");
  });

  it("says a loss swaps the first entry's sides (case 2)", () => {
    const { zh, en } = answer(fa13Contrasts.loss.inputs);
    expect(zh.text).toContain(
      "子公司亏损，第 1 笔借贷对调，借投资收益、贷长期股权投资 800000.00 元",
    );
    expect(en.text).toContain("a loss swaps entry 1 (Dr investment income");
    expect(answer(fa13.inputs).zh.text).not.toContain("借贷对调");
  });

  it("says nothing of intra-group eliminations without an intra-group sale (case 3)", () => {
    for (const text of both(fa13Contrasts.noIntraGroup.inputs)) {
      expect(text).not.toContain("未实现");
      expect(text).not.toMatch(/unrealized|intra-group sale/iu);
      expect(text).not.toContain("内部销售");
    }
  });

  it("adds the principles only in teaching mode, echoing FA-12", () => {
    const zh = demoInterpretAnswer(context(fa13.inputs, true));
    for (const term of [
      "控制",
      "成本法",
      "权益法",
      "FA-12",
      "少数股东权益",
      "少数股东损益",
      "顺流",
    ])
      expect(zh).toContain(term);
    expect(demoInterpretAnswer(context(fa13.inputs, true, "en"))).toContain("FA-12");
    expect(demoInterpretAnswer(context(fa13.inputs, false))).not.toContain("会计原理");
    expect(demoInterpretAnswer(context(fa13.inputs, false, "en"))).not.toContain(
      "Accounting principles",
    );
  });

  it("keeps the widest context within the answer limit in every mode", () => {
    for (const text of both(fa13Widest.inputs)) expect(text.length).toBeLessThanOrEqual(1_200);
  });

  it("keeps only the general text for the whole-set rules (cases 5 and 6)", () => {
    for (const { inputs } of Object.values(fa13Refusals))
      expect(answer(inputs).zh.text).toBe(
        "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
      );
  });
});

// AUDIT-05 (D1152, FA13-3, FA13-5, FA13-6): only the adjusting and eliminating entries the
// result has, and the principles' general condition.
describe("demoConsolidationElimination, entries that exist (AUDIT-05)", () => {
  const incomeOnly = { ...fa13.inputs, subsidiaryDividends: "0.00" };
  const dividendOnly = { ...fa13.inputs, subsidiaryNetIncome: "0.00" };
  const nothing = {
    ...fa13Contrasts.noIntraGroup.inputs,
    subsidiaryNetIncome: "0.00",
    subsidiaryDividends: "0.00",
  };

  it("reverses a dividend only when one is declared", () => {
    expect(answer(fa13.inputs).zh.text).toContain("冲回股利 400000.00 元");
    const income = answer(incomeOnly);
    expect(income.zh.text).toContain("本年未宣告股利，无需冲回");
    expect(income.en.text).toContain("No dividend was declared, so none is reversed.");
    expect(income.zh.text).not.toContain("冲回股利");
  });

  it("recognises no investment income when the income share is zero", () => {
    const { zh, en } = answer(dividendOnly);
    expect(zh.text).toContain(
      "底稿先调为权益法：应享收益份额为 0，不确认投资收益，冲回股利 400000.00 元",
    );
    expect(en.text).toContain(
      "the equity method recognises no investment income on a 0 income share",
    );
    expect(en.text).toContain("The parent's books use the cost method (400000.00 dividend income)");
    expect(zh.text).not.toMatch(/(?<!不)确认投资收益/u);
  });

  it("says no adjusting entry, and names no other entry, when nothing moves", () => {
    const { zh, en } = answer(nothing);
    expect(zh.text).toContain("成本法与权益法下投资相同，底稿无需调整分录");
    expect(en.text).toContain(
      "the investment is the same under both methods, so the worksheet needs no adjusting entry",
    );
    expect(zh.text).not.toContain("底稿先调为权益法");
    expect(zh.text).not.toContain("互相抵销");
    expect(zh.text).not.toContain("没有利润分配可抵销");
    for (const text of both(nothing).filter((t) => t.includes("会计原理")))
      expect(text).not.toContain("个别报表用成本法，底稿上调为权益法");
  });

  it("states the income elimination by the lines it has", () => {
    expect(answer(fa13.inputs).zh.text).toContain("投资收益与子公司利润分配互相抵销");
    expect(answer(incomeOnly).zh.text).toContain(
      "投资收益转入子公司未分配利润，本年没有利润分配可抵销",
    );
    expect(answer(incomeOnly).en.text).toContain(
      "investment income goes to retained earnings; there are no distributions to offset",
    );
    expect(answer(dividendOnly).zh.text).toContain(
      "本年没有投资收益，子公司利润分配 500000.00 元冲减未分配利润",
    );
    expect(answer(dividendOnly).en.text).toContain(
      "with no investment income, the distributions of 500000.00 come out of retained earnings",
    );
  });

  // #905 review: the income line decides the wording, not the parent's share. A loss of 0.01 on
  // an opening equity of 10000000.03 rounds the parent's share to 0.00, so the entry has only
  // `nciIncome` (Cr 0.01) against retained earnings (Dr 0.01).
  it("names neither investment income nor a profit when the entry has only a non-controlling loss", () => {
    const nciLoss = {
      ...nothing,
      subsidiaryOpeningEquity: "10000000.03",
      subsidiaryNetIncome: "-0.01",
    };
    const { zh, en } = answer(nciLoss);
    expect(zh.text).toContain("子公司亏损冲减未分配利润，本年没有利润分配可抵销");
    expect(en.text).toContain("the loss reduces retained earnings; no distributions to offset");
    for (const text of [zh.text, en.text]) {
      expect(text).not.toContain("投资收益");
      expect(text).not.toMatch(/investment income/iu);
    }
    expect(
      answer({ ...nciLoss, subsidiaryOpeningEquity: "10000000.02", subsidiaryNetIncome: "0.01" }).zh
        .text,
    ).toContain("少数股东损益转入子公司未分配利润");
  });

  it("calls a loss against distributions a loss", () => {
    const { zh, en } = answer({ ...fa13Contrasts.loss.inputs, subsidiaryDividends: "100000.00" });
    expect(zh.text).toContain("子公司亏损与利润分配一并冲减未分配利润");
    expect(en.text).toContain("the loss and distributions reduce retained earnings");
    expect(zh.text).not.toContain("互相抵销");
  });

  it("leaves the parent's dividend income out when there is none", () => {
    expect(answer(incomeOnly).en.text).toContain("The parent's books use the cost method; ");
  });

  it("states the principles' adjustment under its condition", () => {
    const taught = demoInterpretAnswer(context(fa13.inputs, true));
    expect(taught).toContain("个别报表用成本法；与权益法有差异时，底稿上调为权益法");
    expect(demoInterpretAnswer(context(fa13.inputs, true, "en"))).toContain(
      "Where the cost and equity methods differ",
    );
  });
});
