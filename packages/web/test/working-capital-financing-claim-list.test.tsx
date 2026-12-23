// FAMA-91 (D1341, D1253 ②): the task's "Claim 渲染清单" — the strategy claim and the
// peakBorrowing claim for each of the five reachable claim pairs (sample, a–d), the boundaries
// (e: 0.01 of peak debt; z′ and z″: a trough ratio shown 1.00 yet above and below 1; r: the
// rounding; g′ and o: ratios of 0; x2′: a trough ratio of exactly 100; w and w2: the widest
// values), in Chinese, and the sample, b and d in English. The sentences are the task book's
// wording, written out here; the figures are the textbook's constants from
// design/tasks/FAMA-91-evidence/recompute-fama91.py. As FAMA-89's
// managerial-statement-analysis-claim-list.test.tsx.
import {
  ma42Contrasts,
  ma42WorkingCapitalFinancing,
  type WorkingCapitalFinancingContrast,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { workingCapitalFinancingEn as en } from "../src/working-capital-financing/working-capital-financing-labels-en.ts";
import { claims, groupedText, typed } from "./working-capital-financing-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** The figures the sentences quote: the trough ratio, idle funds and debt, the peak's debt. */
function figuresOf({ expected }: WorkingCapitalFinancingContrast) {
  return {
    r0: groupedText(expected.trough.ratio),
    i0: groupedText(expected.trough.idleFunds),
    b0: groupedText(expected.trough.temporaryDebt),
    b1: groupedText(expected.peak.temporaryDebt),
  };
}
type Figures = ReturnType<typeof figuresOf>;

const strategy = {
  matching: () =>
    "低谷易变现率等于 1：长期资金恰好支持长期资产与稳定性流动资产，属于配合型筹资策略。",
  conservative: ({ r0, i0 }: Figures) =>
    `低谷易变现率 ${r0} 大于 1：长期资金还支持了部分波动性流动资产，低谷时闲置资金 ${i0}，属于保守型筹资策略。`,
  aggressive: ({ r0, b0 }: Figures) =>
    `低谷易变现率 ${r0} 小于 1：部分稳定性流动资产靠临时性负债支持，低谷时临时性负债 ${b0}，属于激进型筹资策略。`,
};
const peakBorrowing = {
  some: ({ b1 }: Figures) => `高峰时经营性资产超出长期资金的 ${b1} 靠临时性负债支持。`,
  none: () => "高峰时长期资金仍足以支持全部经营性资产，不需要临时性负债。",
};

type Strategy = keyof typeof strategy;
type PeakBorrowing = keyof typeof peakBorrowing;
const c = ma42Contrasts;

/** The five pairs, each with a fixed MA-42 witness, then the boundaries. */
const branches: [string, WorkingCapitalFinancingContrast, Strategy, PeakBorrowing][] = [
  ["conservative, some (sample)", ma42WorkingCapitalFinancing, "conservative", "some"],
  ["matching, some (a)", c.matching, "matching", "some"],
  ["aggressive, some (b)", c.aggressive, "aggressive", "some"],
  ["conservative, none (c)", c.noPeakBorrowing, "conservative", "none"],
  ["matching, none (d)", c.matchingNoPeak, "matching", "none"],
  ["0.01 of peak debt (e)", c.peakCent, "conservative", "some"],
  ["a trough ratio shown 1.00 yet above 1 (z′)", c.troughJustAbove, "conservative", "some"],
  ["a trough ratio shown 1.00 yet below 1 (z″)", c.troughJustBelow, "aggressive", "some"],
  ["the rounding (r)", c.roundedPeak, "conservative", "some"],
  ["sources equal long-term assets (g′)", c.sourcesEqualLongTermAssets, "aggressive", "some"],
  ["the lower bounds (o)", c.lowerBounds, "aggressive", "some"],
  ["a trough ratio of exactly 100 (x2′)", c.ratioHundred, "conservative", "some"],
  ["the widest sources (w)", c.widest, "conservative", "none"],
  ["the widest debt (w2)", c.widestDebt, "aggressive", "some"],
];

describe("FAMA-91 Claim 渲染清单 (D1253 ②)", () => {
  it("covers the five reachable pairs", () => {
    const pairs = new Set(branches.slice(0, 5).map(([, , s, p]) => `${s} ${p}`));
    expect(pairs.size).toBe(5);
  });

  it.each(branches)("%s", async (_branch, contrast, said, peak) => {
    expect(contrast.expected.claims).toEqual({ strategy: said, peakBorrowing: peak });
    await typed(contrast);
    const figures = figuresOf(contrast);
    expect(claims()).toEqual([strategy[said](figures), peakBorrowing[peak](figures)]);
  });

  it.each([
    [
      "z′",
      c.troughJustAbove,
      "低谷易变现率 1.00 大于 1：长期资金还支持了部分波动性流动资产，低谷时闲置资金 0.01，属于保守型筹资策略。",
    ],
    [
      "z″",
      c.troughJustBelow,
      "低谷易变现率 1.00 小于 1：部分稳定性流动资产靠临时性负债支持，低谷时临时性负债 0.01，属于激进型筹资策略。",
    ],
  ] as const)("%s judges a shown 1.00 by its exact value", async (_case, contrast, sentence) => {
    await typed(contrast);
    expect(claims()[0]).toBe(sentence);
  });

  it.each([
    [
      "conservative, some (sample)",
      ma42WorkingCapitalFinancing,
      [
        "The trough ratio 1.25 is above 1: long-term sources also fund part of the temporary current assets, leaving 500,000.00 idle at the trough, a conservative strategy.",
        "At the peak, temporary debt funds the 2,500,000.00 of operating assets beyond long-term sources.",
      ],
    ],
    [
      "aggressive, some (b)",
      c.aggressive,
      [
        "The trough ratio 0.75 is below 1: temporary debt funds part of the permanent current assets, with 500,000.00 of it at the trough, an aggressive strategy.",
        "At the peak, temporary debt funds the 3,500,000.00 of operating assets beyond long-term sources.",
      ],
    ],
    [
      "matching, none (d)",
      c.matchingNoPeak,
      [
        "The trough ratio is 1: long-term sources exactly fund long-term assets and permanent current assets, a matching strategy.",
        "Even at the peak, long-term sources fund all operating assets, so no temporary debt is needed.",
      ],
    ],
  ] as const)("speaks %s in English", async (_branch, contrast, sentences) => {
    await typed(contrast, en);
    expect(claims()).toEqual(sentences);
  });
});
