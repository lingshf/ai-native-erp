// FAMA-60 (D1232 ③, S63 rules 27, 31): every contrast typed into the page shows exactly the claim
// wording of its own `result.claims` — the shared text, never another value's — beside its own
// figures, and the fixed notes. A negative pre-tax profit or Δ and `keep` are emphasised, each with
// its own words or "−", not by colour alone (v100: sales grow, yet keep the current policy).
import {
  creditPolicyClaimFigures,
  creditPolicyClaimText,
  creditPolicyPrinciple,
} from "@erp/core/contracts/credit-policy";
import {
  type CreditPolicyContrast,
  type CreditPolicySampleColumn,
  ma25Contrasts,
  ma25CreditPolicy,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { creditPolicyEn as en } from "../src/credit-policy/credit-policy-labels-en.ts";
import { creditPolicyZh as zh } from "../src/credit-policy/credit-policy-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import type { Language } from "../src/ui/labels.ts";
import { figures, fill, open, shown, type Text } from "./credit-policy-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, CreditPolicyContrast][] = [
  ["sample", ma25CreditPolicy],
  ...Object.entries(ma25Contrasts),
];

/** The claim a contrast's expected claims choose, as the page words it. */
const claimOf = ({ expected }: CreditPolicyContrast, language: Language) =>
  creditPolicyClaimText(
    language,
    expected.claims,
    creditPolicyClaimFigures(expected, (value) => decimalText(value, language)),
  );

/** Words only one decision says in Chinese, whatever the figures. */
const stems = {
  adopt: "应采用拟改的信用政策",
  indifferent: "仅凭本页的计算无法区分",
  keep: "应维持现行信用政策",
} as const;
const rowLabels = [
  ["contribution", "cp.contributionRow"],
  ["interest", "cp.interestRow"],
  ["badDebts", "cp.badDebtsRow"],
  ["discountCost", "cp.discountCostRow"],
  ["collectionCost", "cp.collectionCostRow"],
  ["result", "cp.resultRow"],
] as const satisfies readonly (readonly [keyof CreditPolicySampleColumn, keyof typeof zh])[];

/** The table a contrast's expected figures fill, as the page shows them in Chinese. */
function rowsOf({ expected }: CreditPolicyContrast) {
  const zhText = (value: string) => decimalText(value, "zh");
  return rowLabels.map(([item, label]) => [
    zh[label],
    ...[expected.current, expected.proposed, expected.delta].map((column) => zhText(column[item])),
  ]);
}
/** The emphasised texts: negative pre-tax profits and Δ, then the `keep` claim. */
const emphasised = () =>
  [...document.querySelectorAll(".cp-emphasis")].map((node) => node.textContent);
function expectedEmphasis(contrast: CreditPolicyContrast) {
  const { current, proposed, delta, claims } = contrast.expected;
  const negative = [current, proposed, delta]
    .map((column) => column.result)
    .filter((value) => value.startsWith("-"))
    .map((value) => decimalText(value, "zh"));
  return claims.decision === "keep" ? [...negative, claimOf(contrast, "zh")] : negative;
}

describe("FAMA-60 claim per contrast (rule 31)", () => {
  it.each(cases)("%s: only its own claim's wording, its own figures", async (_name, contrast) => {
    await open();
    fill(contrast.inputs);
    expect(shown()).toContain(claimOf(contrast, "zh"));
    const { decision } = contrast.expected.claims;
    for (const [value, stem] of Object.entries(stems))
      expect(shown().includes(stem)).toBe(value === decision);
    expect(shown()).toContain(creditPolicyPrinciple("zh"));
    expect(figures()).toEqual(rowsOf(contrast));
    expect(emphasised()).toEqual(expectedEmphasis(contrast));
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's claim and the fixed notes in %s", async (language, t) => {
    await open("?sample=MA-25", [], t as Text);
    expect(shown()).toContain(claimOf(ma25CreditPolicy, language));
    for (const key of ["cp.assume.year", "cp.assume.interest", "cp.assume.scope"] as const)
      expect(shown()).toContain(t[key]);
    expect(shown()).toContain(creditPolicyPrinciple(language));
  });

  it("v100: sales grow by 6,000,000.00, yet the page says keep the current policy", async () => {
    await open();
    fill(ma25Contrasts.noMargin.inputs);
    expect(figures().at(-1)).toEqual([
      zh["cp.resultRow"],
      "−920,000.00",
      "−1,700,000.00",
      "−780,000.00",
    ]);
    expect(shown()).toContain("拟改方案的税前损益比现行方案少 780,000.00，应维持现行信用政策。");
  });
});
