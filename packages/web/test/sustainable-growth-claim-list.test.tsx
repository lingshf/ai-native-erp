// FAMA-80 (D1316 ⑤, D1253 ②): the task's "Claim 渲染清单" — the method sentence and the exact gap
// sentence for each of the three values and the boundaries (c: gp = g; c′: shown equal, exactly
// above; d: breq = 100%; e: nothing retained; f′: just below the whole-set rule) and the widest
// figures (w1, w2), in Chinese, and the three values in English. Every figure is from
// design/tasks/FAMA-80-evidence/recompute-fama80.out.txt.
import {
  ma36Contrasts,
  ma36SustainableGrowth,
  type SustainableGrowthContrast,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sustainableGrowthEn as en } from "../src/sustainable-growth/sustainable-growth-labels-en.ts";
import { claims, typed } from "./sustainable-growth-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** ROE, b, g. */
const method = (roe: string, b: string, g: string) =>
  `权益净利率为 ${roe}%，可持续增长率 = ${roe}% × ${b}% ÷（1 − ${roe}% × ${b}%）= ${g}%。`;
const within = (gp: string, g: string) =>
  `计划增长率 ${gp}% 不超过可持续增长率 ${g}%，不必增发新股或改变经营效率、财务政策。`;
const closes = (gp: string, g: string, breq: string) =>
  `计划增长率 ${gp}% 超过可持续增长率 ${g}%；其他比率不变时，利润留存率需提高到 ${breq}%。`;
const cannotClose = (gp: string, g: string, breq: string) =>
  `计划增长率 ${gp}% 超过可持续增长率 ${g}%；其他比率不变时所需利润留存率 ${breq}% 超过 100%，只提高留存做不到，需提高经营效率、财务杠杆或增发新股。`;
const sampleMethod = method("20.00", "40.00", "8.70");

/** The three gap values, each with a fixed MA-36 witness, and the boundaries. */
const branches: [string, SustainableGrowthContrast, string[]][] = [
  [
    "retentionCloses (sample)",
    ma36SustainableGrowth,
    [sampleMethod, closes("12.00", "8.70", "53.57")],
  ],
  ["within (a, gp 8)", ma36Contrasts.within, [sampleMethod, within("8.00", "8.70")]],
  [
    "retentionCannotClose (b, gp 50), breq 166.67",
    ma36Contrasts.cannotClose,
    [sampleMethod, cannotClose("50.00", "8.70", "166.67")],
  ],
  [
    "gp = g is within (c, b 100 and gp 25)",
    ma36Contrasts.equalToRate,
    [method("20.00", "100.00", "25.00"), within("25.00", "25.00")],
  ],
  [
    "gp shown equal to g still exceeds it (c′, gp 8.70)",
    ma36Contrasts.shownEqual,
    [sampleMethod, closes("8.70", "8.70", "40.02")],
  ],
  [
    "breq = 100% is closed by retention (d, gp 25)",
    ma36Contrasts.fullRetention,
    [sampleMethod, closes("25.00", "8.70", "100.00")],
  ],
  [
    "nothing retained and nothing planned (e)",
    ma36Contrasts.noRetention,
    [method("20.00", "0.00", "0.00"), within("0.00", "0.00")],
  ],
  [
    "just below the whole-set rule (f′, PM 50 and b 99.99)",
    ma36Contrasts.belowRule,
    [method("100.00", "99.99", "999,900.00"), within("12.00", "999,900.00")],
  ],
  [
    "the widest g keeps its digit groups (w1)",
    ma36Contrasts.w1,
    [
      method("12,987.01", "0.77", "99,999,999,999,900.00"),
      within("100.00", "99,999,999,999,900.00"),
    ],
  ],
  [
    "the widest required retention (w2)",
    ma36Contrasts.w2,
    [method("0.00", "100.00", "0.00"), cannotClose("100.00", "0.00", "50,000,000.00")],
  ],
];

const enMethod =
  "Return on equity is 20.00%, so the sustainable growth rate is 20.00% × 40.00% ÷ (1 − 20.00% × 40.00%) = 8.70%.";

describe("FAMA-80 Claim 渲染清单 (D1253 ②)", () => {
  it.each(branches)("%s", async (_branch, contrast, sentences) => {
    await typed(contrast);
    expect(claims()).toEqual(sentences);
  });

  it.each([
    [
      "retentionCloses (sample)",
      ma36SustainableGrowth,
      [
        enMethod,
        "Planned growth of 12.00% exceeds the 8.70% sustainable rate; with the other ratios unchanged, retention must rise to 53.57%.",
      ],
    ],
    [
      "within (a)",
      ma36Contrasts.within,
      [
        enMethod,
        "Planned growth of 8.00% does not exceed the 8.70% sustainable rate, so no new shares or change in efficiency or financial policy is needed.",
      ],
    ],
    [
      "retentionCannotClose (b)",
      ma36Contrasts.cannotClose,
      [
        enMethod,
        "Planned growth of 50.00% exceeds the 8.70% sustainable rate; with the other ratios unchanged it needs retention of 166.67%, above 100%, so the company must improve efficiency, raise leverage or issue shares.",
      ],
    ],
  ] as const)("speaks %s in English", async (_branch, contrast, sentences) => {
    await typed(contrast, en);
    expect(claims()).toEqual(sentences);
  });
});
