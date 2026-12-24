import { ma44Contrasts as cases, ma44GradualSupply as ma44, withMa44 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { gradualSupplyContext, NEVER } from "./support/demo-answer-cases-gradual-supply.ts";
import { answer, everyAnswer, named } from "./support/gradual-supply-answers.ts";
import { claimExpectations } from "./support/gradual-supply-claim-patterns.ts";

// FAMA-95 (D1353) AC 4 and 6: the demo answer quotes the context's own figures in the task book's
// order — the inputs, the method sentence, the cheaper and tradeOff claims — in both languages,
// word for word as recompute-fama95.py prints the sample and b, at the lengths it counts for the
// six claim witnesses; each claim value's sentence appears only in that value's cases, with and
// without the teaching paragraph (S63 rule 31). The Copilot instruction's side is in
// http/ai-interpret-ma-s86-gradual-supply.test.ts, the D990 bounds in
// demo-ai-gradual-supply-bounds.test.ts.

/** recompute-fama95.py: the sample's and b's answers with the teaching paragraph. */
const printed = {
  sample: {
    zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。年需要量 3,600 件，每日耗用 10.00，储存变动成本率 20.00%；自制每次生产准备成本 600.00、单位成本 3.00、日产量 50.00；外购每次订货成本 10.00、单价 4.00。自制按陆续供应模型：经济批量 3,000.00，每批送货 60.00 天，存货相关总成本 1,440.00，购置成本 10,800.00，总成本 12,240.00。外购按基本模型：经济订货量 300.00，存货相关总成本 240.00，购置成本 14,400.00，总成本 14,640.00。自制的总成本低于外购。一个方案的购置成本较低，另一个的存货相关总成本较低，所以比较两项之和。",
    en: "Demo interpretation: a template with these numbers filled in, not a real analysis. Annual demand 3,600, daily usage 10.00, carrying rate 20.00%; make: setup cost 600.00 per run, unit cost 3.00, daily output 50.00; buy: order cost 10.00, unit price 4.00. Make (gradual supply): lot 3,000.00, delivered over 60.00 days, inventory cost 1,440.00, acquisition cost 10,800.00, total 12,240.00. Buy (basic model): order quantity 300.00, inventory cost 240.00, acquisition cost 14,400.00, total 14,640.00. Making costs less in total than buying. One option costs less to acquire and the other less to hold, so the totals are compared.",
  },
  b: {
    zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。年需要量 3,600 件，每日耗用 10.00，储存变动成本率 20.00%；自制每次生产准备成本 5,400.00、单位成本 3.00、日产量 50.00；外购每次订货成本 10.00、单价 4.00。自制按陆续供应模型：经济批量 9,000.00，每批送货 180.00 天，存货相关总成本 4,320.00，购置成本 10,800.00，总成本 15,120.00。外购按基本模型：经济订货量 300.00，存货相关总成本 240.00，购置成本 14,400.00，总成本 14,640.00。外购的总成本低于自制。一个方案的购置成本较低，另一个的存货相关总成本较低，所以比较两项之和。",
    en: "Demo interpretation: a template with these numbers filled in, not a real analysis. Annual demand 3,600, daily usage 10.00, carrying rate 20.00%; make: setup cost 5,400.00 per run, unit cost 3.00, daily output 50.00; buy: order cost 10.00, unit price 4.00. Make (gradual supply): lot 9,000.00, delivered over 180.00 days, inventory cost 4,320.00, acquisition cost 10,800.00, total 15,120.00. Buy (basic model): order quantity 300.00, inventory cost 240.00, acquisition cost 14,400.00, total 14,640.00. Buying costs less in total than making. One option costs less to acquire and the other less to hold, so the totals are compared.",
  },
};
/** The task book's teaching table (中英教学段) as the answer closes with it. */
const principles = {
  zh: "\n\n管理会计原理：边送货边耗用时，最高库存 = 经济批量 × (1 − d/p)，d 为每日耗用量，p 为日产量。经济批量 = √(2KD ÷ (Kc(1 − d/p)))，存货相关总成本 = √(2KDKc(1 − d/p))，K 为每次生产准备成本，D 为年需要量，Kc 为单位储存变动成本。外购按基本模型计算；自制与外购比较购置成本与存货相关总成本之和。本页只计算，不记账。",
  en: "\n\nManagement accounting principles: When stock arrives while it is used, peak stock = lot × (1 − d/p), with d daily usage and p daily output. Economic lot = √(2KD ÷ (Kc(1 − d/p))) and inventory cost = √(2KDKc(1 − d/p)), with K setup cost, D annual demand and Kc carrying cost per unit. Buying follows the basic model; the options are compared on acquisition plus inventory cost. Nothing is posted.",
};

/** recompute-fama95.py LENS: the six claim witnesses' answer lengths with teaching, zh and en. */
const witnesses = [
  { name: "sample", input: ma44.inputs, lengths: [516, 1023] },
  { name: "a", input: cases.lowSetup.inputs, lengths: [499, 991] },
  { name: "b", input: cases.highSetup.inputs, lengths: [519, 1026] },
  { name: "c", input: cases.costlyMake.inputs, lengths: [504, 996] },
  { name: "e", input: cases.sameTradeOff.inputs, lengths: [517, 1025] },
  { name: "f", input: cases.sameNoTradeOff.inputs, lengths: [501, 994] },
];

describe("demoGradualSupply", () => {
  it.each(["sample", "b"] as const)("%s: word for word as the recompute prints it", (name) => {
    const input = name === "sample" ? ma44.inputs : cases.highSetup.inputs;
    for (const language of ["zh", "en"] as const)
      expect(answer(language, input)).toBe(`${printed[name][language]}${principles[language]}`);
  });

  it.each(witnesses)("$name: the lengths the recompute counts", ({ input, lengths }) => {
    expect([answer("zh", input).length, answer("en", input).length]).toEqual(lengths);
  });

  it("the inputs are quoted normalised: 03600 as 3,600, 600.0 as 600.00, 20.0 as 20.00", () => {
    const spelled = withMa44({ annualDemand: "03600", setupCost: "600.0", carryingRate: "20.0" });
    expect(everyAnswer(spelled)).toEqual(everyAnswer(ma44.inputs));
  });

  it.each(named)("%s says only its own claims' sentences and no NEVER word", (_, input) => {
    const { said, unsaid } = claimExpectations(gradualSupplyContext(input).result.claims);
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });

  it("adds the teaching paragraph only when teaching", () => {
    expect(answer("zh", ma44.inputs, false)).toBe(printed.sample.zh);
    expect(answer("en", cases.lowSetup.inputs, false)).not.toContain("principles: ");
  });
});
