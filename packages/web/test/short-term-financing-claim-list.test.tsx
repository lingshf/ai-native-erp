// FAMA-81 (D1319 ⑤, D1253 ②): the task's "Claim 渲染清单" — the method sentence and the exact
// financing sentence for each of the three values and the boundaries (b: equal costs; b′: shown
// equal, exactly above; c: no discount days; d: no compensating balance; e′: one day between the
// periods) and the widest figures (w1, w2), in Chinese, and the three values in English. Every
// figure is from design/tasks/FAMA-81-evidence/recompute-fama81.out.txt.
import {
  ma37Contrasts,
  ma37ShortTermFinancing,
  type ShortTermFinancingContrast,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { shortTermFinancingEn as en } from "../src/short-term-financing/short-term-financing-labels-en.ts";
import { claims, typed } from "./short-term-financing-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** The five inputs in Tab order (d, D, N, r, k) and the two results, without "%". */
interface Figures {
  readonly d: string;
  readonly D: string;
  readonly N: string;
  readonly r: string;
  readonly k: string;
  readonly C: string;
  readonly E: string;
}

const method = ({ d, D, N, r, k, C, E }: Figures) =>
  `放弃现金折扣的成本 = ${d}% ÷（1 − ${d}%）× 360 ÷（${N} − ${D}）= ${C}%；短期借款实际利率 = ${r}% ÷（1 − ${k}%）= ${E}%。`;
const borrow = ({ C, E }: Figures) =>
  `放弃现金折扣的成本 ${C}% 高于短期借款实际利率 ${E}%，按本页口径应借入短期借款，在折扣期内付款享受折扣。`;
const forgo = ({ C, E }: Figures) =>
  `放弃现金折扣的成本 ${C}% 低于短期借款实际利率 ${E}%，按本页口径应放弃折扣，在信用期末付款。`;
const indifferent = ({ C }: Figures) =>
  `放弃现金折扣的成本与短期借款实际利率相等，都是 ${C}%，按本页口径两种做法成本相同。`;

const sample: Figures = {
  d: "2.00",
  D: "10",
  N: "30",
  r: "12.00",
  k: "20.00",
  C: "36.73",
  E: "15.00",
};
const figuresOf = {
  sample,
  a: { ...sample, d: "1.00", N: "60", C: "7.27" },
  b: { ...sample, d: "1.00", r: "10.00", k: "45.00", C: "18.18", E: "18.18" },
  b2: { ...sample, d: "1.00", r: "18.18", k: "0.00", C: "18.18", E: "18.18" },
  c: { ...sample, D: "0", C: "24.49" },
  d: { ...sample, k: "0.00", E: "12.00" },
  e2: { ...sample, N: "11", C: "734.69" },
  w1: { d: "99.99", D: "0", N: "1", r: "0.01", k: "0.00", C: "359,964,000.00", E: "0.01" },
  w2: { d: "0.01", D: "0", N: "365", r: "100.00", k: "99.99", C: "0.01", E: "1,000,000.00" },
} satisfies Record<string, Figures>;

type Say = (figures: Figures) => string;
const line = (figures: Figures, claim: Say) => [method(figures), claim(figures)];

/** The three financing values, each with a fixed MA-37 witness, and the boundaries. */
const branches: [string, ShortTermFinancingContrast, string[]][] = [
  ["borrowToTakeDiscount (sample)", ma37ShortTermFinancing, line(figuresOf.sample, borrow)],
  ["forgoDiscount (a, 1/10, n/60)", ma37Contrasts.forgo, line(figuresOf.a, forgo)],
  ["indifferent (b, r 10 and k 45)", ma37Contrasts.equal, line(figuresOf.b, indifferent)],
  [
    "shown equal, exactly above, still borrows (b′, r 18.18 and k 0)",
    ma37Contrasts.shownEqual,
    line(figuresOf.b2, borrow),
  ],
  ["no discount days (c, D 0)", ma37Contrasts.noDiscountDays, line(figuresOf.c, borrow)],
  ["no compensating balance (d, k 0)", ma37Contrasts.noBalance, line(figuresOf.d, borrow)],
  ["one day between the periods (e′, N 11)", ma37Contrasts.oneDay, line(figuresOf.e2, borrow)],
  [
    "the widest forgo cost keeps its digit groups (w1)",
    ma37Contrasts.w1,
    line(figuresOf.w1, borrow),
  ],
  ["the widest effective rate (w2)", ma37Contrasts.w2, line(figuresOf.w2, forgo)],
];

const enMethod = (d: string, N: string, r: string, k: string, C: string, E: string) =>
  `Cost of forgoing the discount = ${d}% ÷ (1 − ${d}%) × 360 ÷ (${N} − 10) = ${C}%; effective loan rate = ${r}% ÷ (1 − ${k}%) = ${E}%.`;

describe("FAMA-81 Claim 渲染清单 (D1253 ②)", () => {
  it.each(branches)("%s", async (_branch, contrast, sentences) => {
    await typed(contrast);
    expect(claims()).toEqual(sentences);
  });

  it.each([
    [
      "borrowToTakeDiscount (sample)",
      ma37ShortTermFinancing,
      [
        enMethod("2.00", "30", "12.00", "20.00", "36.73", "15.00"),
        "The 36.73% cost of forgoing the discount is above the 15.00% effective loan rate, so on this page's basis the company should borrow and pay within the discount period.",
      ],
    ],
    [
      "forgoDiscount (a)",
      ma37Contrasts.forgo,
      [
        enMethod("1.00", "60", "12.00", "20.00", "7.27", "15.00"),
        "The 7.27% cost of forgoing the discount is below the 15.00% effective loan rate, so on this page's basis the company should forgo the discount and pay at the end of the credit period.",
      ],
    ],
    [
      "indifferent (b)",
      ma37Contrasts.equal,
      [
        enMethod("1.00", "30", "10.00", "45.00", "18.18", "18.18"),
        "The cost of forgoing the discount equals the effective loan rate at 18.18%, so on this page's basis both choices cost the same.",
      ],
    ],
  ] as const)("speaks %s in English", async (_branch, contrast, sentences) => {
    await typed(contrast, en);
    expect(claims()).toEqual(sentences);
  });
});
