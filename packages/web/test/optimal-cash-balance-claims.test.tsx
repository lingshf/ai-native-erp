// FAMA-61 (D1233 claims, S63 rules 27, 31): every contrast typed into the page shows exactly the
// claim wording of its own `result.claims` — the shared text, never another position's — beside
// its own figures, and the fixed notes. No position is a warning; only a negative Δ is
// emphasised, and its "−" says so in words too.
import {
  optimalCashBalanceClaimFigures,
  optimalCashBalanceClaimText,
  optimalCashBalancePrinciple,
} from "@erp/core/contracts/optimal-cash-balance";
import {
  type OptimalCashBalanceContrast,
  type OptimalCashBalanceSampleColumn,
  ma26Contrasts,
  ma26OptimalCashBalance,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { decimalText } from "../src/management/page-text.ts";
import { optimalCashBalanceEn as en } from "../src/optimal-cash-balance/optimal-cash-balance-labels-en.ts";
import { optimalCashBalanceZh as zh } from "../src/optimal-cash-balance/optimal-cash-balance-labels.ts";
import type { Language } from "../src/ui/labels.ts";
import { figures, fill, formula, open, shown, type Text } from "./optimal-cash-balance-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, OptimalCashBalanceContrast][] = [
  ["sample", ma26OptimalCashBalance],
  ...Object.entries(ma26Contrasts),
];

/** The claim a contrast's expected claims choose, as the page words it. */
const claimOf = ({ expected }: OptimalCashBalanceContrast, language: Language) =>
  optimalCashBalanceClaimText(
    language,
    expected.claims,
    optimalCashBalanceClaimFigures(expected, (value) => decimalText(value, language)),
  );

/** Words only one position says in Chinese, whatever the figures. */
const stems = {
  above: "高于最佳现金持有量",
  below: "低于最佳现金持有量",
  optimal: "等于最佳现金持有量",
} as const;
const rowLabels = [
  ["balance", "ocb.balanceRow"],
  ["opportunityCost", "ocb.opportunityCostRow"],
  ["transactionCost", "ocb.transactionCostRow"],
  ["totalCost", "ocb.totalCostRow"],
  ["conversions", "ocb.conversionsRow"],
] as const satisfies readonly (readonly [keyof OptimalCashBalanceSampleColumn, keyof typeof zh])[];

/** The table a contrast's expected figures fill, as the page shows them in Chinese. */
function rowsOf({ expected }: OptimalCashBalanceContrast) {
  const zhText = (value: string) => decimalText(value, "zh");
  return rowLabels.map(([item, label]) => [
    zh[label],
    zhText(expected.optimal[item]),
    zhText(expected.current[item]),
  ]);
}
const emphasised = () =>
  [...document.querySelectorAll(".ocb-emphasis")].map((node) => node.textContent);
const expectedEmphasis = (contrast: OptimalCashBalanceContrast) =>
  contrast.expected.delta.startsWith("-") ? [claimOf(contrast, "zh")] : [];

describe("FAMA-61 claim per contrast (rule 31)", () => {
  it.each(cases)("%s: only its own claim's wording, its own figures", async (_name, contrast) => {
    await open();
    fill(contrast.inputs);
    expect(shown()).toContain(claimOf(contrast, "zh"));
    const { position } = contrast.expected.claims;
    for (const [value, stem] of Object.entries(stems))
      expect(shown().includes(stem)).toBe(value === position);
    expect(shown()).toContain(optimalCashBalancePrinciple("zh"));
    expect(figures()).toEqual(rowsOf(contrast));
    expect(formula()).toBe(
      `C* = √(2TF/K) ≈ ${decimalText(contrast.expected.optimal.balance, "zh")}`,
    );
    expect(emphasised()).toEqual(expectedEmphasis(contrast));
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's claim and the fixed notes in %s", async (language, t) => {
    await open("?sample=MA-26", [], t as Text);
    expect(shown()).toContain(claimOf(ma26OptimalCashBalance, language));
    for (const key of [
      "ocb.assume.even",
      "ocb.assume.fixed",
      "ocb.assume.scope",
      "ocb.rounding",
    ] as const)
      expect(shown()).toContain(t[key]);
    expect(shown()).toContain(optimalCashBalancePrinciple(language));
  });

  it("below: C0 30,000.00 costs 900.00 more than C* 60,000.00", async () => {
    await open();
    fill(ma26Contrasts.below.inputs);
    expect(figures()[3]).toEqual([zh["ocb.totalCostRow"], "3,600.00", "4,500.00"]);
    expect(shown()).toContain(
      "现行现金持有量 30,000.00 低于最佳现金持有量 60,000.00。按现行持有量计算的总成本减去最佳持有量的总成本为 900.00。",
    );
  });
});
