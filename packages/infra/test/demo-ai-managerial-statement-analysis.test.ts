import {
  ma41Contrasts as cases,
  ma41ManagerialStatementAnalysis as ma41,
  withMa41,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  NEVER,
  managerialStatementAnalysisContext,
} from "./support/demo-answer-cases-managerial-statement-analysis.ts";
import { answer, everyAnswer, named } from "./support/managerial-statement-analysis-answers.ts";
import {
  claimExpectations,
  factorPattern,
  factsPattern,
  methodPattern,
} from "./support/managerial-statement-analysis-claim-patterns.ts";

// FAMA-89 (D1337) AC 4 and 6: the demo answer quotes the context's own figures in the task book's
// order — the ten inputs, the method and substitution sentences, the two claims — in both
// languages, word for word as recompute-fama89.py prints the sample, c, f and k; each claim value's
// sentence appears only in that value's cases, with and without the teaching paragraph (S63 rule
// 31). The Copilot instruction's side is in
// http/ai-interpret-ma-s83-managerial-statement-analysis.test.ts, the D990 bounds in
// demo-ai-managerial-statement-analysis-bounds.test.ts.
const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};
/** The task book's teaching table (中英教学段) as the answer closes with it. */
const principles = {
  zh: "\n\n管理会计原理：管理用财务报表把资产、负债分为经营与金融两类，净经营资产 = 净负债 + 股东权益。权益净利率 = 净经营资产净利率 + 经营差异率 × 净财务杠杆，经营差异率为正时借款提高权益净利率。连环替代法按固定顺序逐项替换，各项影响之和等于权益净利率的变动。本页只计算，不记账。",
  en: "\n\nManagement accounting principles: Managerial statements split items into operating and financial ones: NOA = net debt + equity. ROE = RNOA + operating spread × leverage; with a positive spread, debt raises ROE. Chain substitution swaps one factor at a time; the effects sum to the change in ROE. Nothing is posted.",
};

/** The facts sentence for the sample's prior year and this year's NOPAT and interest. */
const facts = {
  zh: (P1: string, I1: string, A1 = "2,700,000.00", D1 = "1,200,000.00") =>
    `上年 / 本年：营业收入 6,000,000.00 / 7,560,000.00，税后经营净利润 360,000.00 / ${P1}，税后利息费用 48,000.00 / ${I1}，净经营资产 2,400,000.00 / ${A1}，净负债 800,000.00 / ${D1}。`,
  en: (P1: string, I1: string, A1 = "2,700,000.00", D1 = "1,200,000.00") =>
    `Prior / this year: revenue 6,000,000.00 / 7,560,000.00, NOPAT 360,000.00 / ${P1}, after-tax interest 48,000.00 / ${I1}, NOA 2,400,000.00 / ${A1}, net debt 800,000.00 / ${D1}.`,
};
const method = {
  zh: (R1: string, i1: string, L1: string, roe1: string, d: string) =>
    `上年净经营资产净利率 15.00%、税后利息率 6.00%、净财务杠杆 0.50，权益净利率 19.50%；本年依次为 ${R1}%、${i1}%、${L1}、${roe1}%；权益净利率变动 ${d} 个百分点。`,
  en: (R1: string, i1: string, L1: string, roe1: string, d: string) =>
    `Prior year: RNOA 15.00%, after-tax interest rate 6.00%, leverage 0.50, ROE 19.50%; this year: ${R1}%, ${i1}%, ${L1}, ${roe1}%; change ${d} points.`,
};
const factor = {
  zh: (e1: string, e2: string, e3: string) =>
    `连环替代法依次替换净经营资产净利率、税后利息率、净财务杠杆，影响分别为 ${e1}、${e2}、${e3} 个百分点。`,
  en: (e1: string, e2: string, e3: string) =>
    `Chain substitution (RNOA, then the interest rate, then leverage) gives effects of ${e1}, ${e2} and ${e3} points.`,
};
const tie = {
  zh: "三项影响中有两项或三项的绝对值相同且最大，没有单一的主要因素。",
  en: "Two or three effects share the largest size, so no single factor leads.",
};

/** recompute-fama89.py: the sample, c, f and k, each sentence after the opening, with lengths. */
const printed = [
  {
    name: "sample",
    input: ma41.inputs,
    lengths: [596, 1062],
    zh: [
      facts.zh("378,000.00", "84,000.00"),
      method.zh("14.00", "7.00", "0.80", "19.60", "0.10"),
      factor.zh("-1.50", "-0.50", "2.10"),
      "本年经营差异率 7.00% 为正：净经营资产净利率高于税后利息率，借款提高了权益净利率。",
      "三项影响中净财务杠杆变动的影响（2.10 个百分点）绝对值最大，权益净利率的变动主要来自借款比重。",
    ],
    en: [
      facts.en("378,000.00", "84,000.00"),
      method.en("14.00", "7.00", "0.80", "19.60", "0.10"),
      factor.en("-1.50", "-0.50", "2.10"),
      "This year's operating spread (7.00%) is positive: RNOA exceeds the after-tax interest rate, so debt raises ROE.",
      "The leverage change has the largest effect (2.10 points): ROE moved mainly with the share of debt.",
    ],
  },
  {
    name: "c",
    input: cases.tied.inputs,
    lengths: [580, 1037],
    zh: [
      facts.zh("378,000.00", "108,000.00"),
      method.zh("14.00", "9.00", "0.80", "18.00", "-1.50"),
      factor.zh("-1.50", "-1.50", "1.50"),
      "本年经营差异率 5.00% 为正：净经营资产净利率高于税后利息率，借款提高了权益净利率。",
      tie.zh,
    ],
    en: [
      facts.en("378,000.00", "108,000.00"),
      method.en("14.00", "9.00", "0.80", "18.00", "-1.50"),
      factor.en("-1.50", "-1.50", "1.50"),
      "This year's operating spread (5.00%) is positive: RNOA exceeds the after-tax interest rate, so debt raises ROE.",
      tie.en,
    ],
  },
  {
    name: "f",
    input: cases.negativeProfit.inputs,
    lengths: [605, 1072],
    zh: [
      facts.zh("315,000.00", "320,000.00", "2,100,000.00", "2,000,000.00"),
      method.zh("15.00", "16.00", "20.00", "-5.00", "-24.50"),
      factor.zh("0.00", "-5.00", "-19.50"),
      "本年经营差异率 -1.00% 为负：净经营资产净利率低于税后利息率，借款降低了权益净利率。",
      "三项影响中净财务杠杆变动的影响（-19.50 个百分点）绝对值最大，权益净利率的变动主要来自借款比重。",
    ],
    en: [
      facts.en("315,000.00", "320,000.00", "2,100,000.00", "2,000,000.00"),
      method.en("15.00", "16.00", "20.00", "-5.00", "-24.50"),
      factor.en("0.00", "-5.00", "-19.50"),
      "This year's operating spread (-1.00%) is negative: RNOA is below the after-tax interest rate, so debt lowers ROE.",
      "The leverage change has the largest effect (-19.50 points): ROE moved mainly with the share of debt.",
    ],
  },
  {
    name: "k",
    input: cases.zeroTied.inputs,
    lengths: [573, 1030],
    zh: [
      facts.zh("526,500.00", "234,000.00"),
      method.zh("19.50", "19.50", "0.80", "19.50", "0.00"),
      factor.zh("6.75", "-6.75", "0.00"),
      "本年经营差异率为 0：净经营资产净利率等于税后利息率，借款不改变权益净利率。",
      tie.zh,
    ],
    en: [
      facts.en("526,500.00", "234,000.00"),
      method.en("19.50", "19.50", "0.80", "19.50", "0.00"),
      factor.en("6.75", "-6.75", "0.00"),
      "This year's operating spread is 0: RNOA equals the after-tax interest rate, so debt leaves ROE unchanged.",
      tie.en,
    ],
  },
] as const;

describe("demoManagerialStatementAnalysis", () => {
  it.each(printed)("$name: word for word as the recompute prints it", (example) => {
    const [zhLength, enLength] = example.lengths;
    const zh = answer("zh", example.input);
    expect(zh).toBe(`${opening.zh}${example.zh.join("")}${principles.zh}`);
    expect(zh).toHaveLength(zhLength);
    const en = answer("en", example.input);
    expect(en).toBe(`${[opening.en, ...example.en].join(" ")}${principles.en}`);
    expect(en).toHaveLength(enLength);
  });

  it("the inputs are quoted normalised: 07560000 as 7,560,000.00, 84000.0 as 84,000.00", () => {
    const spelled = withMa41({ currentRevenue: "07560000", currentInterest: "84000.0" });
    expect(everyAnswer(spelled)).toEqual(everyAnswer(ma41.inputs));
    expect(answer("zh", withMa41({ priorNetDebt: "800000" }))).toContain(printed[0].zh[0]);
  });

  it("w quotes the widest inputs and figures, grouped", () => {
    expect(answer("en", cases.widest.inputs)).toContain(
      "Prior / this year: revenue 101,000,000.00 / 0.01, NOPAT 101,000,000.00 / 0.00, after-tax interest 0.00 / 990,099,009.00, NOA 1,010,000.00 / 999,999,999.09, net debt 1,000,000.00 / 990,099,009.00.",
    );
    expect(answer("zh", cases.widest.inputs)).toContain(
      "上年净经营资产净利率 10,000.00%、税后利息率 0.00%、净财务杠杆 100.00，权益净利率 1,010,000.00%；本年依次为 0.00%、100.00%、100.00、-10,000.00%；权益净利率变动 -1,020,000.00 个百分点。",
    );
  });

  it.each(named)("%s says only its own claims' sentences", (_, input) => {
    const { said, unsaid } = claimExpectations(
      managerialStatementAnalysisContext(input).result.claims,
    );
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).toMatch(factsPattern);
      expect(text).toMatch(methodPattern);
      expect(text).toMatch(factorPattern);
      expect(text).not.toMatch(NEVER);
    }
  });
});

describe("demoManagerialStatementAnalysis teaching", () => {
  it("adds the teaching paragraph only when teaching", () => {
    expect(answer("zh", ma41.inputs, true)).toContain("管理会计原理");
    expect(answer("zh", ma41.inputs, false)).toBe(`${opening.zh}${printed[0].zh.join("")}`);
    expect(answer("en", cases.tied.inputs, false)).not.toContain("principles: ");
  });
});
