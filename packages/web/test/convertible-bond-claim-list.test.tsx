// FAMA-85 (D1327 ⑤, D1253 ②): the task's "Claim 渲染清单" — the method sentence, the conversion
// claim and the range claim for each of the six claim pairs (sample, a–e) and the boundaries (h:
// exactly the straight-bond rate; h′ and h″: shown 12.00% yet above and below it; t: exactly the
// pre-tax cost of equity; q: converts at exactly the call price; k10: called at maturity), in
// Chinese, and the sample, b and c in English. Every figure is from
// design/tasks/FAMA-85-evidence/recompute-fama85.out.txt.
import {
  type ConvertibleBondContrast,
  ma39Contrasts,
  ma39ConvertibleBond,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { convertibleBondEn as en } from "../src/convertible-bond/convertible-bond-labels-en.ts";
import { claims, typed } from "./convertible-bond-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** The figures the sentences quote: Ic, k, FV_k, the cost, CV_k and C; rd, ke, T and kp, no "%". */
interface Figures {
  readonly Ic: string;
  readonly k: string;
  readonly FV: string;
  readonly cost: string;
  readonly CV: string;
  readonly C: string;
}

const method = ({ Ic, k, FV, cost }: Figures) =>
  `每年利息 ${Ic}，第 ${k} 年末底线价值 ${FV}；投资者现金流的内含报酬率即税前筹资成本 ${cost}%；税前股权成本 = 15.00% ÷（1 − 25.00%）= 20.00%。`;
const convert = ({ k, CV, C }: Figures) =>
  `第 ${k} 年末转换价值 ${CV} 高于赎回价格 ${C}，投资者选择转换。`;
const redeem = ({ k, CV, C }: Figures) =>
  `第 ${k} 年末转换价值 ${CV} 不高于赎回价格 ${C}，投资者接受赎回。`;
const within = ({ cost }: Figures) =>
  `按本页口径，税前筹资成本 ${cost}% 高于普通债券利率 12.00%、低于税前股权成本 20.00%，在可接受区间内。`;
const tooLow = ({ cost }: Figures) =>
  `按本页口径，税前筹资成本 ${cost}% 不高于普通债券利率 12.00%，投资者不会购买；需提高票面利率或转换比率。`;
const tooHigh = ({ cost }: Figures) =>
  `按本页口径，税前筹资成本 ${cost}% 不低于税前股权成本 20.00%，发行人不会发行；需降低票面利率或转换比率。`;

const sample: Figures = {
  Ic: "100.00",
  k: "8",
  FV: "1,402.59",
  cost: "13.14",
  CV: "1,402.59",
  C: "1,050.00",
};
const noGrowth = { Ic: "120.00", FV: "1,000.00", CV: "880.00", C: "1,000.00", cost: "12.00" };
const figuresOf = {
  sample,
  a: { ...sample, FV: "1,204.34", CV: "1,204.34", cost: "11.68" },
  b: { ...sample, FV: "1,031.06", CV: "1,031.06", cost: "10.43" },
  c: { ...sample, FV: "2,805.17", CV: "2,805.17", cost: "20.67" },
  d: { ...sample, Ic: "220.00", FV: "1,169.01", CV: "880.00", cost: "22.28" },
  e: { ...sample, Ic: "130.00", FV: "1,016.90", CV: "880.00", cost: "13.39" },
  h: { ...sample, ...noGrowth },
  t: { ...sample, ...noGrowth, Ic: "200.00", FV: "1,135.20", cost: "20.00" },
  q: { ...sample, FV: "1,050.00", CV: "1,050.00", cost: "10.43" },
  k10: { ...sample, k: "10", FV: "1,575.95", CV: "1,575.95", cost: "13.11" },
} satisfies Record<string, Figures>;

type Say = (figures: Figures) => string;
const line = (figures: Figures, conversion: Say, range: Say) => [
  method(figures),
  conversion(figures),
  range(figures),
];

/** The six claim pairs, each with a fixed MA-39 witness, and the boundaries. */
const branches: [string, ConvertibleBondContrast, string[]][] = [
  ["convert, within (sample)", ma39ConvertibleBond, line(figuresOf.sample, convert, within)],
  ["convert, tooLow (a, g 4)", ma39Contrasts.slowGrowth, line(figuresOf.a, convert, tooLow)],
  ["redeem, tooLow (b, g 2)", ma39Contrasts.redeemed, line(figuresOf.b, redeem, tooLow)],
  ["convert, tooHigh (c, R 80)", ma39Contrasts.doubleRatio, line(figuresOf.c, convert, tooHigh)],
  ["redeem, tooHigh (d, g 0, c 22)", ma39Contrasts.highCoupon, line(figuresOf.d, redeem, tooHigh)],
  [
    "redeem, within (e, g 0, c 13)",
    ma39Contrasts.redeemedWithin,
    line(figuresOf.e, redeem, within),
  ],
  [
    "exactly the straight-bond rate is not above it (h)",
    ma39Contrasts.atStraightRate,
    line(figuresOf.h, redeem, tooLow),
  ],
  [
    "shown 12.00% yet above the straight-bond rate (h′, P 999.99)",
    ma39Contrasts.justAbove,
    line(figuresOf.h, redeem, within),
  ],
  [
    "shown 12.00% and below the straight-bond rate (h″, P 1,000.01)",
    ma39Contrasts.justBelow,
    line(figuresOf.h, redeem, tooLow),
  ],
  [
    "exactly the pre-tax cost of equity is not below it (t)",
    ma39Contrasts.atEquityCost,
    line(figuresOf.t, redeem, tooHigh),
  ],
  [
    "a conversion value equal to the call price is redeemed (q)",
    ma39Contrasts.atCallPrice,
    line(figuresOf.q, redeem, tooLow),
  ],
  ["called at maturity (k10)", ma39Contrasts.atMaturity, line(figuresOf.k10, convert, within)],
];

const enMethod = (FV: string, cost: string) =>
  `Coupon 100.00 a year; floor value ${FV} at year 8; the investor's IRR, the pre-tax cost, is ${cost}%; pre-tax cost of equity = 15.00% ÷ (1 − 25.00%) = 20.00%.`;

describe("FAMA-85 Claim 渲染清单 (D1253 ②)", () => {
  it.each(branches)("%s", async (_branch, contrast, sentences) => {
    await typed(contrast);
    expect(claims()).toEqual(sentences);
  });

  it.each([
    [
      "convert, within (sample)",
      ma39ConvertibleBond,
      [
        enMethod("1,402.59", "13.14"),
        "At year 8 the conversion value 1,402.59 is above the call price 1,050.00, so the investor converts.",
        "On this page's basis, the pre-tax cost 13.14% is above the straight-bond rate 12.00% and below the pre-tax cost of equity 20.00%: within the acceptable range.",
      ],
    ],
    [
      "redeem, tooLow (b)",
      ma39Contrasts.redeemed,
      [
        enMethod("1,031.06", "10.43"),
        "At year 8 the conversion value 1,031.06 is not above the call price 1,050.00, so the investor takes the call price.",
        "On this page's basis, the pre-tax cost 10.43% is not above the straight-bond rate 12.00%, so investors will not buy; raise the coupon or the conversion ratio.",
      ],
    ],
    [
      "convert, tooHigh (c)",
      ma39Contrasts.doubleRatio,
      [
        enMethod("2,805.17", "20.67"),
        "At year 8 the conversion value 2,805.17 is above the call price 1,050.00, so the investor converts.",
        "On this page's basis, the pre-tax cost 20.67% is not below the pre-tax cost of equity 20.00%, so the issuer will not issue; lower the coupon or the conversion ratio.",
      ],
    ],
  ] as const)("speaks %s in English", async (_branch, contrast, sentences) => {
    await typed(contrast, en);
    expect(claims()).toEqual(sentences);
  });
});
