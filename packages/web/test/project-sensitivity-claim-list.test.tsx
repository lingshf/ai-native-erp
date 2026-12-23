// FAMA-87 (D1332 ⑤, D1253 ②): the task's "Claim 渲染清单" — the method sentence, the price
// sentence, the runnerUp claim and the adverseTen claim for each of the six claim pairs (sample,
// b–f), the boundaries (g: a price coefficient of exactly 10; g′: shown 10.00 yet below it; h: a
// price coefficient of exactly 10,000; k: a fixed-cost coefficient of exactly −0.1) and the one-
// field changes s1 and s2, in Chinese, and the sample, b and d in English. Every figure is from
// design/tasks/FAMA-87-evidence/recompute-fama87.out.txt; it prints the price's break-even only
// for the sample and the answers b–d, so for the rest the price sentence is checked up to it. As
// FAMA-85's convertible-bond-claim-list.test.tsx.
import {
  type ProjectSensitivityContrast,
  ma40Contrasts,
  ma40ProjectSensitivity,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { projectSensitivityEn as en } from "../src/project-sensitivity/project-sensitivity-labels-en.ts";
import { claims, typed } from "./project-sensitivity-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/**
 * The figures the sentences quote: D, OCF, A, NPV, m and v; the coefficients cp, cq and cv; the
 * price's break-even pc and change pg when the recompute output prints them.
 */
interface Figures {
  readonly D: string;
  readonly ocf: string;
  readonly A: string;
  readonly npv: string;
  readonly m: string;
  readonly v: string;
  readonly cp: string;
  readonly cq: string;
  readonly cv: string;
  readonly pc?: string;
  readonly pg?: string;
}

const method = ({ D, ocf, A, npv }: Figures) =>
  `年折旧 ${D}，年税后营业现金流量 ${ocf}，年金现值系数 ${A}，净现值 ${npv}；敏感系数 = 净现值变动百分比 ÷ 变量变动百分比（各变量单独 +10%）。`;
/** The price sentence, or its words up to the break-even when that is not printed. */
const top = ({ cp, pc, pg }: Figures) =>
  `单价的敏感系数 ${cp} 绝对值最大，临界值 ${pc === undefined ? "" : `${pc}，变动率 ${pg}%。`}`;
const volume = ({ cq, m, v }: Figures) =>
  `其次是销量（敏感系数 ${cq}）：单位边际贡献 ${m} 高于单位变动成本 ${v}。`;
const unitVariableCost = ({ cv, m, v }: Figures) =>
  `其次是单位变动成本（敏感系数 ${cv}）：单位变动成本 ${v} 高于单位边际贡献 ${m}。`;
const tie = ({ cq, cv, m }: Figures) =>
  `销量与单位变动成本并列其次（敏感系数 ${cq} 与 ${cv}）：单位边际贡献 ${m} 等于单位变动成本。`;
const fragile = (list: string) => `按本页口径，${list}单独不利变动 10% 就会使净现值不为正。`;
const robust = "按本页口径，各变量单独不利变动 10%，净现值仍为正。";

const sample: Figures = {
  D: "120,000.00",
  ocf: "180,000.00",
  A: "3.7908",
  npv: "82,341.62",
  m: "40.00",
  v: "60.00",
  cp: "34.53",
  cq: "13.81",
  cv: "-20.72",
  pc: "97.10",
  pg: "-2.90",
};
const later = { pc: undefined, pg: undefined };
const oneYear = { A: "0.9091", m: "90.00", v: "10.00", cv: "-1.00", ...later };
const g: Figures = { ...sample, ...oneYear, D: "7,170.00", ocf: "8,887.00", npv: "909.09" };
const figuresOf = {
  sample,
  b: { ...sample, m: "60.00", v: "40.00", cq: "20.72", cv: "-13.81" },
  c: { ...sample, m: "50.00", v: "50.00", cq: "17.26", cv: "-17.26" },
  d: { ...sample, ocf: "405,000.00", npv: "935,268.64", m: "70.00", v: "80.00" },
  e: { ...sample, ...later, ocf: "480,000.00", npv: "1,219,577.65", m: "80.00", v: "70.00" },
  f: { ...sample, ...later, ocf: "442,500.00", npv: "1,077,423.15", m: "75.00", v: "75.00" },
  g: { ...g, cp: "10.00", cq: "9.00" },
  gPrime: { ...g, D: "7,169.99", npv: "909.10", cp: "10.00", cq: "9.00" },
  h: { ...g, D: "800.00", ocf: "980.00", npv: "90.91", m: "1.00", v: "999.00" },
  k: { ...g, D: "8,000.00", ocf: "9,800.00", cp: "11.00", cq: "9.90" },
  s1: { ...sample, ...later, ocf: "292,500.00", npv: "508,805.13", m: "55.00", v: "45.00" },
  s2: { ...sample, ...later, ocf: "255,000.00", npv: "366,650.63", cp: "7.75", cv: "-4.65" },
} satisfies Record<string, Figures>;
const coefficients = {
  d: { cp: "4.56", cq: "2.13", cv: "-2.43", pc: "117.10", pg: "-21.93" },
  e: { cp: "3.50", cq: "1.86", cv: "-1.63" },
  f: { cp: "3.96", cq: "1.98", cv: "-1.98" },
  h: { cp: "10000.00", cq: "10.00", cv: "-9990.00" },
  s1: { cp: "5.59", cq: "3.07", cv: "-2.51" },
} as const;

type Say = (figures: Figures) => string;
const line = (figures: Figures, runnerUp: Say, adverse: string) => [
  method(figures),
  top(figures),
  runnerUp(figures),
  adverse,
];
const three = "单价、销量、单位变动成本";
const four = `${three}、年固定付现成本`;

/** The six claim pairs, each with a fixed MA-40 witness, the boundaries and s1, s2. */
const branches: [string, ProjectSensitivityContrast, string[]][] = [
  [
    "unitVariableCost, fragile (sample)",
    ma40ProjectSensitivity,
    line(sample, unitVariableCost, fragile(three)),
  ],
  ["volume, fragile (b)", ma40Contrasts.volumeNext, line(figuresOf.b, volume, fragile(four))],
  ["tie, fragile (c)", ma40Contrasts.tied, line(figuresOf.c, tie, fragile(four))],
  [
    "unitVariableCost, robust (d)",
    ma40Contrasts.robust,
    line({ ...figuresOf.d, ...coefficients.d }, unitVariableCost, robust),
  ],
  [
    "volume, robust (e)",
    ma40Contrasts.robustVolumeNext,
    line({ ...figuresOf.e, ...coefficients.e }, volume, robust),
  ],
  [
    "tie, robust (f)",
    ma40Contrasts.robustTied,
    line({ ...figuresOf.f, ...coefficients.f }, tie, robust),
  ],
  [
    "a price coefficient of exactly 10 is fragile (g)",
    ma40Contrasts.priceAtTen,
    line(figuresOf.g, volume, fragile("单价")),
  ],
  [
    "shown 10.00 yet below 10 is robust (g′)",
    ma40Contrasts.priceBelowTen,
    line(figuresOf.gPrime, volume, robust),
  ],
  [
    "a price coefficient of exactly 10,000 is allowed (h)",
    ma40Contrasts.priceAtBound,
    line({ ...figuresOf.h, ...coefficients.h }, unitVariableCost, fragile(three)),
  ],
  [
    "a fixed-cost coefficient of exactly −0.1 is allowed (k)",
    ma40Contrasts.fixedCostAtBound,
    line(figuresOf.k, volume, fragile("单价")),
  ],
  [
    "v 45 turns both claims (s1)",
    ma40Contrasts.lowerCost,
    line({ ...figuresOf.s1, ...coefficients.s1 }, volume, robust),
  ],
  [
    "F 100,000 turns only adverseTen (s2)",
    ma40Contrasts.lowerFixedCost,
    line(figuresOf.s2, unitVariableCost, robust),
  ],
];

const enMethod = (ocf: string, npv: string) =>
  `Depreciation 120,000.00, after-tax operating cash flow ${ocf} a year, annuity factor 3.7908, NPV ${npv}; coefficient = % change in NPV ÷ % change in the variable (each +10% alone).`;

describe("FAMA-87 Claim 渲染清单 (D1253 ②)", () => {
  it.each(branches)("%s", async (_branch, contrast, sentences) => {
    await typed(contrast);
    const [first, price, ...claimed] = sentences;
    expect(claims()).toHaveLength(4);
    expect(claims()[0]).toBe(first);
    expect(claims()[1]?.startsWith(price ?? "-")).toBe(true);
    expect(claims().slice(2)).toEqual(claimed);
  });

  it.each([
    [
      "unitVariableCost, fragile (sample)",
      ma40ProjectSensitivity,
      [
        enMethod("180,000.00", "82,341.62"),
        "Price is the most sensitive (coefficient 34.53; break-even 97.10, change -2.90%).",
        "Next is unit variable cost (-20.72): 60.00 exceeds the unit contribution margin 40.00.",
        "On this page's basis, a 10% adverse change in price, volume or unit variable cost alone leaves NPV not positive.",
      ],
    ],
    [
      "volume, fragile (b)",
      ma40Contrasts.volumeNext,
      [
        enMethod("180,000.00", "82,341.62"),
        "Price is the most sensitive (coefficient 34.53; break-even 97.10, change -2.90%).",
        "Next is volume (20.72): the unit contribution margin 60.00 exceeds the unit variable cost 40.00.",
        "On this page's basis, a 10% adverse change in price, volume, unit variable cost or fixed cash cost alone leaves NPV not positive.",
      ],
    ],
    [
      "unitVariableCost, robust (d)",
      ma40Contrasts.robust,
      [
        enMethod("405,000.00", "935,268.64"),
        "Price is the most sensitive (coefficient 4.56; break-even 117.10, change -21.93%).",
        "Next is unit variable cost (-2.43): 80.00 exceeds the unit contribution margin 70.00.",
        "On this page's basis, NPV stays positive after any single 10% adverse change.",
      ],
    ],
  ] as const)("speaks %s in English", async (_branch, contrast, sentences) => {
    await typed(contrast, en);
    expect(claims()).toEqual(sentences);
  });
});
