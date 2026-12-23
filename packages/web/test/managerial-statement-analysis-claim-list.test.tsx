// FAMA-89 (D1337 ⑤, D1253 ②): the task's "Claim 渲染清单" — the substitution sentence, the spread
// claim and the mainDriver claim for each of the eleven reachable claim pairs (sample, a–h, j, k),
// the boundaries (z′: a spread shown 0.00 yet positive; u: nothing changes, a tie; o: the lower
// bounds; r: the rounding gap; x2′: an interest rate of exactly 100%), in Chinese, and the sample,
// d and h in English. The sentences are the task book's wording, written out here; the figures
// are the textbook's constants from design/tasks/FAMA-89-evidence/recompute-fama89.py. As FAMA-87's
// project-sensitivity-claim-list.test.tsx.
import {
  type ManagerialStatementAnalysisContrast,
  ma41Contrasts,
  ma41ManagerialStatementAnalysis,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { managerialStatementAnalysisEn as en } from "../src/managerial-statement-analysis/managerial-statement-analysis-labels-en.ts";
import { claims, groupedText, typed } from "./managerial-statement-analysis-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** The figures the sentences quote: this year's spread and the three effects, grouped. */
function figuresOf({ expected }: ManagerialStatementAnalysisContrast) {
  return {
    s1: groupedText(expected.current.spread),
    e1: groupedText(expected.effects.operating),
    e2: groupedText(expected.effects.interestRate),
    e3: groupedText(expected.effects.leverage),
  };
}
type Figures = ReturnType<typeof figuresOf>;

const factor = ({ e1, e2, e3 }: Figures) =>
  `连环替代法依次替换净经营资产净利率、税后利息率、净财务杠杆，影响分别为 ${e1}、${e2}、${e3} 个百分点。`;
const spread = {
  positive: ({ s1 }: Figures) =>
    `本年经营差异率 ${s1}% 为正：净经营资产净利率高于税后利息率，借款提高了权益净利率。`,
  negative: ({ s1 }: Figures) =>
    `本年经营差异率 ${s1}% 为负：净经营资产净利率低于税后利息率，借款降低了权益净利率。`,
  zero: () => "本年经营差异率为 0：净经营资产净利率等于税后利息率，借款不改变权益净利率。",
};
const mainDriver = {
  operating: ({ e1 }: Figures) =>
    `三项影响中净经营资产净利率变动的影响（${e1} 个百分点）绝对值最大，权益净利率的变动主要来自经营。`,
  interestRate: ({ e2 }: Figures) =>
    `三项影响中税后利息率变动的影响（${e2} 个百分点）绝对值最大，权益净利率的变动主要来自借款成本。`,
  leverage: ({ e3 }: Figures) =>
    `三项影响中净财务杠杆变动的影响（${e3} 个百分点）绝对值最大，权益净利率的变动主要来自借款比重。`,
  tie: () => "三项影响中有两项或三项的绝对值相同且最大，没有单一的主要因素。",
};

type Spread = keyof typeof spread;
type Driver = keyof typeof mainDriver;
const c = ma41Contrasts;

/** The eleven pairs, each with a fixed MA-41 witness, then the boundaries. */
const branches: [string, ManagerialStatementAnalysisContrast, Spread, Driver][] = [
  ["positive, leverage (sample)", ma41ManagerialStatementAnalysis, "positive", "leverage"],
  ["positive, operating (a)", c.operatingDown, "positive", "operating"],
  ["positive, interestRate (b)", c.interestRateLeads, "positive", "interestRate"],
  ["positive, tie (c)", c.tied, "positive", "tie"],
  ["negative, operating (d)", c.negativeOperating, "negative", "operating"],
  ["negative, interestRate (e)", c.negativeInterestRate, "negative", "interestRate"],
  ["negative, leverage (f)", c.negativeProfit, "negative", "leverage"],
  ["negative, tie (g)", c.negativeTied, "negative", "tie"],
  ["zero, operating (h)", c.zeroSpread, "zero", "operating"],
  ["zero, interestRate (j)", c.zeroInterestRate, "zero", "interestRate"],
  ["zero, tie (k)", c.zeroTied, "zero", "tie"],
  ["a spread shown 0.00 yet positive (z′)", c.spreadJustPositive, "positive", "operating"],
  ["nothing changes: a tie at 0 (u)", c.unchanged, "positive", "tie"],
  ["the lower bounds (o)", c.zeroAtFloor, "zero", "operating"],
  ["the rounding gap (r)", c.roundingGap, "positive", "leverage"],
  ["an interest rate of exactly 100% (x2′)", c.interestAtHundred, "negative", "interestRate"],
];

describe("FAMA-89 Claim 渲染清单 (D1253 ②)", () => {
  it("covers the eleven reachable pairs", () => {
    const pairs = new Set(branches.slice(0, 11).map(([, , s, d]) => `${s} ${d}`));
    expect(pairs.size).toBe(11);
  });

  it.each(branches)("%s", async (_branch, contrast, said, driver) => {
    expect(contrast.expected.claims).toEqual({ spread: said, mainDriver: driver });
    await typed(contrast);
    const figures = figuresOf(contrast);
    expect(claims()).toEqual([factor(figures), spread[said](figures), mainDriver[driver](figures)]);
  });

  it("z′ says a spread of 0.00% is positive, as the exact value is", async () => {
    await typed(c.spreadJustPositive);
    expect(claims()[1]).toBe(
      "本年经营差异率 0.00% 为正：净经营资产净利率高于税后利息率，借款提高了权益净利率。",
    );
  });

  it.each([
    [
      "positive, leverage (sample)",
      ma41ManagerialStatementAnalysis,
      [
        "Chain substitution (RNOA, then the interest rate, then leverage) gives effects of -1.50, -0.50 and 2.10 points.",
        "This year's operating spread (7.00%) is positive: RNOA exceeds the after-tax interest rate, so debt raises ROE.",
        "The leverage change has the largest effect (2.10 points): ROE moved mainly with the share of debt.",
      ],
    ],
    [
      "negative, operating (d)",
      c.negativeOperating,
      [
        "Chain substitution (RNOA, then the interest rate, then leverage) gives effects of -15.00, -0.50 and -0.60 points.",
        "This year's operating spread (-2.00%) is negative: RNOA is below the after-tax interest rate, so debt lowers ROE.",
        "The RNOA change has the largest effect (-15.00 points): ROE moved mainly with operations.",
      ],
    ],
    [
      "zero, tie (k)",
      c.zeroTied,
      [
        "Chain substitution (RNOA, then the interest rate, then leverage) gives effects of 6.75, -6.75 and 0.00 points.",
        "This year's operating spread is 0: RNOA equals the after-tax interest rate, so debt leaves ROE unchanged.",
        "Two or three effects share the largest size, so no single factor leads.",
      ],
    ],
  ] as const)("speaks %s in English", async (_branch, contrast, sentences) => {
    await typed(contrast, en);
    expect(claims()).toEqual(sentences);
  });
});
