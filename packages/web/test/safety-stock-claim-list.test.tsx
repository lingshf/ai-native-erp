// FAMA-93 (D1348, D1253 ②): the task's "Claim 渲染清单" — the safetyStock claim and the stockout
// claim for each of the four claim pairs (sample, a–c), the boundaries (t and u0k0: ties taking
// the smaller safety stock; k0 and u0: a free cost; m and r: a mean that is not whole and the
// rounding; z: a shortage shown 0.00 that remains; o: the lower bounds; x2′: rows at 0% that
// rise; w: the widest values), in Chinese, and the sample, b and c in English. The sentences are
// the task book's wording, written out here; the figures are the textbook's constants from
// design/tasks/FAMA-93-evidence/recompute-fama93.py. As FAMA-91's
// working-capital-financing-claim-list.test.tsx.
import { ma43Contrasts, ma43SafetyStock, type SafetyStockContrast } from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { safetyStockEn as en } from "../src/safety-stock/safety-stock-labels-en.ts";
import { claims, groupedText, typed } from "./safety-stock-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** The figures the sentences quote: the lowest option's safety stock and expected shortage. */
function figuresOf({ expected }: SafetyStockContrast) {
  return {
    b: groupedText(expected.lowest.safetyStock),
    s: groupedText(expected.lowest.expectedShortage),
  };
}
type Figures = ReturnType<typeof figuresOf>;

const safetyStock = {
  positive: ({ b }: Figures) =>
    `保险储备 ${b} 时总成本最低：它的年储存成本低于它减少的年缺货成本。`,
  none: () => "不设保险储备时总成本最低，再订货点就是交货期平均需求。",
};
const stockout = {
  remaining: ({ s }: Figures) => `此时仍可能缺货，每次期望缺货量 ${s}。`,
  none: () => "此时交货期需求超过再订货点的概率为 0，每次期望缺货量为 0。",
};

type SafetyStock = keyof typeof safetyStock;
type Stockout = keyof typeof stockout;
const c = ma43Contrasts;

/** The four pairs, each with a fixed MA-43 witness, then the boundaries. */
const branches: [string, SafetyStockContrast, SafetyStock, Stockout][] = [
  ["positive, remaining (sample)", ma43SafetyStock, "positive", "remaining"],
  ["none, none (a)", c.certain, "none", "none"],
  ["positive, none (b)", c.costlyStockout, "positive", "none"],
  ["none, remaining (c)", c.cheapStockout, "none", "remaining"],
  ["a tie taking no safety stock (t)", c.tie, "none", "remaining"],
  ["free carrying (k0)", c.freeCarrying, "positive", "none"],
  ["free stockouts (u0)", c.freeStockout, "none", "remaining"],
  ["both free, every option tied (u0k0)", c.freeBoth, "none", "remaining"],
  ["a mean that is not whole (m)", c.fractionalMean, "positive", "remaining"],
  ["the rounding (r)", c.roundedTotal, "positive", "remaining"],
  ["a shortage shown 0.00 (z)", c.hiddenShortage, "none", "remaining"],
  ["the lower bounds (o)", c.lowerBounds, "none", "none"],
  ["rows at 0% that rise (x2′)", c.zeroRowsRising, "positive", "none"],
  ["the widest values (w)", c.widest, "positive", "none"],
];

describe("FAMA-93 Claim 渲染清单 (D1253 ②)", () => {
  it("covers the four pairs", () => {
    const pairs = new Set(branches.slice(0, 4).map(([, , level, left]) => `${level} ${left}`));
    expect(pairs.size).toBe(4);
  });

  it.each(branches)("%s", async (_branch, contrast, level, left) => {
    expect(contrast.expected.claims).toEqual({ safetyStock: level, stockout: left });
    await typed(contrast);
    const figures = figuresOf(contrast);
    expect(claims()).toEqual([safetyStock[level](figures), stockout[left](figures)]);
  });

  it.each([
    ["the sample", ma43SafetyStock, "此时仍可能缺货，每次期望缺货量 0.50。"],
    ["z", c.hiddenShortage, "此时仍可能缺货，每次期望缺货量 0.00。"],
  ] as const)("%s judges the shortage by its exact value", async (_case, contrast, sentence) => {
    await typed(contrast);
    expect(claims()[1]).toBe(sentence);
  });

  it("w quotes the widest safety stock grouped", async () => {
    await typed(c.widest);
    expect(claims()[0]).toBe(
      "保险储备 4,999,999.50 时总成本最低：它的年储存成本低于它减少的年缺货成本。",
    );
  });

  it.each([
    [
      "positive, remaining (sample)",
      ma43SafetyStock,
      [
        "Total cost is lowest with 10.00 of safety stock: its carrying cost is below the stockout cost it saves.",
        "Shortages are still possible: expected shortage per order is 0.50.",
      ],
    ],
    [
      "positive, none (b)",
      c.costlyStockout,
      [
        "Total cost is lowest with 20.00 of safety stock: its carrying cost is below the stockout cost it saves.",
        "Demand then exceeds the reorder point with probability 0, so expected shortage is 0.",
      ],
    ],
    [
      "none, remaining (c)",
      c.cheapStockout,
      [
        "Total cost is lowest with no safety stock, so the reorder point is the mean lead-time demand.",
        "Shortages are still possible: expected shortage per order is 3.00.",
      ],
    ],
  ] as const)("speaks %s in English", async (_branch, contrast, sentences) => {
    await typed(contrast, en);
    expect(claims()).toEqual(sentences);
  });
});
