// AUDIT-02 (D1144) ③: moving each claim into its contracts function changes no behaviour. For every
// page's sample and each of its textbook contrasts, the claim agrees with the expressions the page
// and the ✦ demo answer used before, rewritten here as they were.
import { describe, expect, it } from "vitest";
import {
  type CashBudgetClaims,
  type CashBudgetFigures,
  type CashBudgetInput,
  calculateCashBudget,
  cashBudgetClaims,
} from "@erp/core/contracts/cash-budget";
import {
  below,
  calculateEarningsPerShare,
  type EarningsPerShareInput,
  earningsPerShareBasis,
  earningsPerShareClaims,
  earningsPerShareExact,
} from "@erp/core/contracts/earnings-per-share";
import { calculateProductMix, productMixClaims } from "@erp/core/contracts/product-mix";
import { calculateSpecialOrder, specialOrderClaims } from "@erp/core/contracts/special-order";
import {
  calculateTransferPricing,
  type ProfitEffect,
  type ProfitTone,
  transferPricingClaims,
} from "@erp/core/contracts/transfer-pricing";
import {
  fa23Contrasts,
  fa23EarningsPerShare,
  fa23Largest,
  ma9Contrasts,
  ma9SpecialOrder,
  ma12Contrasts,
  ma12ProductMix,
  ma14Contrasts,
  ma14TransferPricing,
  ma19CashBudget,
  ma19Contrasts,
  ma19Limits,
} from "@erp/core/textbook";

/** `[name, inputs]` for the sample and every contrast, as `it.each` rows. */
function cases<Inputs>(
  sample: { readonly inputs: Inputs },
  ...contrasts: Record<string, { readonly inputs: Inputs }>[]
): [string, Inputs][] {
  const named = contrasts.flatMap((group) => Object.entries(group));
  const rows = named.map(([name, { inputs }]): [string, Inputs] => [name, inputs]);
  return [["sample", sample.inputs], ...rows];
}

/** The figures of a result the page shows; a result with field issues fails the case. */
function figuresOf<Result extends object>(
  result: Result,
): Exclude<Result, { readonly issues: unknown }> {
  expect(result).not.toHaveProperty("issues");
  return result as Exclude<Result, { readonly issues: unknown }>;
}

describe("FA-23: the page's old dilution checks against earningsPerShareClaims", () => {
  const rows = cases<EarningsPerShareInput>(fa23EarningsPerShare, fa23Contrasts, {
    largest: fa23Largest,
  });
  it.each(rows)("%s", (_, input) => {
    const figures = figuresOf(calculateEarningsPerShare(input));
    const { steps, loss } = figures;
    const claims = earningsPerShareClaims(figures);
    expect(claims.lossAntidilutive).toBe(loss && steps.some((step) => step.ranked));
    expect(claims.noneDilutive).toBe(!steps.some((step) => step.included));
    // ✦ compared the exact diluted and basic EPS; the claims no longer run the dilution again.
    const exact = earningsPerShareExact(earningsPerShareBasis(input));
    expect(claims.dilutedBelowBasic).toBe(below(exact.diluted, exact.basic));
  });
});

describe("MA-19: the page's old settled note against cashBudgetClaims", () => {
  // ✦ already read `cashBudgetClaims` (D1136), so its side of the three-way check is the claim.
  const oldNote = ({ outstanding, totals }: CashBudgetFigures) => {
    if (outstanding.length > 0) return null;
    return Number(totals.borrowed) > 0 ? "cash.noOutstanding" : "cash.noLoan";
  };
  const newNote = ({ allRepaid, noBorrowing }: CashBudgetClaims) => {
    if (allRepaid) return "cash.noOutstanding";
    return noBorrowing ? "cash.noLoan" : null;
  };
  it.each(cases<CashBudgetInput>(ma19CashBudget, ma19Contrasts, ma19Limits))("%s", (_, input) => {
    const figures = figuresOf(calculateCashBudget(input));
    expect(newNote(cashBudgetClaims(figures))).toBe(oldNote(figures));
  });
});

describe("MA-9: the page's and ✦'s old checks against specialOrderClaims", () => {
  it.each(cases(ma9SpecialOrder, ma9Contrasts))("%s", (_, inputs) => {
    const figures = figuresOf(calculateSpecialOrder(inputs));
    const claims = specialOrderClaims(figures);
    // The page and the demo answer both compared the shown units with "0".
    expect(claims.withinCapacity).toBe(figures.displacedUnits === "0");
    expect(claims.negativeOpportunity).toBe(figures.incremental.opportunityCost.startsWith("-"));
  });
});

describe("MA-12: the page's and ✦'s old check against productMixClaims", () => {
  it.each(cases(ma12ProductMix, ma12Contrasts))("%s", (_, inputs) => {
    const figures = figuresOf(calculateProductMix(inputs));
    // The page and the demo answer both read the shown difference's sign.
    const oldNotOptimal = figures.byUnitContribution.difference.startsWith("-");
    expect(productMixClaims(figures).rankingNotOptimal).toBe(oldNotOptimal);
  });
});

describe("MA-14: the page's and ✦'s old tones against transferPricingClaims", () => {
  const slight = (effect: ProfitEffect): ProfitTone =>
    effect === "gain" ? "slightGain" : "slightLoss";
  /** The page's old `toneOf`: the shown change tested with a regex. */
  const pageTone = (change: string, effect: ProfitEffect): ProfitTone => {
    if (effect === "zero") return "zero";
    return /^-?0\.00$/u.test(change) ? slight(effect) : effect;
  };
  /** The demo answer's old `change`: the shown change compared with "0.00". */
  const demoTone = (change: string, effect: ProfitEffect): ProfitTone => {
    if (effect === "zero") return "zero";
    return change === "0.00" ? slight(effect) : effect;
  };
  it.each(cases(ma14TransferPricing, ma14Contrasts))("%s", (_, inputs) => {
    const figures = figuresOf(calculateTransferPricing(inputs));
    const claims = transferPricingClaims(figures);
    const { companyGain, companyEffect } = figures.range;
    const changes: [string, ProfitEffect, ProfitTone][] = [
      [companyGain, companyEffect, claims.company],
    ];
    for (const name of ["market", "costPlus", "negotiated"] as const) {
      const method = figures[name];
      const tones = claims[name];
      if (!method || !tones) continue;
      changes.push([method.sellerGain, method.sellerEffect, tones.seller]);
      changes.push([method.buyerGain, method.buyerEffect, tones.buyer]);
    }
    for (const [change, effect, tone] of changes) {
      expect(tone).toBe(pageTone(change, effect));
      expect(tone).toBe(demoTone(change, effect));
    }
  });
});
