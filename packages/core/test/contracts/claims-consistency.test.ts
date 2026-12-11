// AUDIT-02 (D1144) ③ and AUDIT-03 (D1145) ④: moving each claim into its contracts function changes
// no behaviour. For every page's sample and each of its textbook contrasts, the claim agrees with
// the expressions the page and the ✦ demo answer used before, rewritten here as they were; the two
// corrections of D1145 ②③ are asserted as known differences.
import { describe, expect, it } from "vitest";
import {
  type BondPayableInputs,
  bondPayableClaims,
  calculateBondPayable,
} from "@erp/core/contracts/bond-payable";
import { calculateEquityMethod, equityMethodClaims } from "@erp/core/contracts/equity-method";
import {
  calculateIntangibleAsset,
  type IntangibleAssetInput,
  intangibleAssetClaims,
} from "@erp/core/contracts/intangible-asset";
import {
  calculateInventoryCosting,
  type InventoryCostingFigures,
  inventoryCostingClaims,
} from "@erp/core/contracts/inventory-costing";
import {
  calculateInventoryWriteDown,
  inventoryWriteDownClaims,
  inventoryWriteDownJournal,
} from "@erp/core/contracts/inventory-write-down";
import {
  calculateProfitAppropriation,
  type ProfitAppropriationInputs,
  profitAppropriationClaims,
} from "@erp/core/contracts/profit-appropriation";
import {
  calculateRevenueRecognition,
  type RevenueRecognitionInput,
  revenueRecognitionClaims,
} from "@erp/core/contracts/revenue-recognition";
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
  fa8Contrasts,
  fa8InventoryCosting,
  fa9Contrasts,
  fa9InventoryWriteDown,
  fa10Contrasts,
  fa10ProfitAppropriation,
  fa12Contrasts,
  fa12EquityMethod,
  fa12Widest,
  fa19BondPayable,
  fa19Contrasts,
  fa19Limits,
  fa19Refusals,
  fa19Smallest,
  fa21Contrasts,
  fa21RevenueRecognition,
  fa22Contrasts,
  fa22IntangibleAsset,
  fa22Largest,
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

/** A shown two-place amount in whole cents, as the old page and ✦ code compared them. */
const cents = (amount: string) => BigInt(amount.replace(".", ""));

describe("FA-8: the page's old costRanks and ✦'s old rankSentence against inventoryCostingClaims", () => {
  const methods = ["fifo", "weightedAverage", "movingAverage"] as const;
  /** The page's old `costRanks`: ties all marked, nothing marked when the three are equal. */
  const costRanks = (result: InventoryCostingFigures) => {
    const costs = methods.map((method) => cents(result[method].costOfGoodsSold));
    const [low, , high] = [...costs].sort((a, b) => Number(a - b));
    const ranks: Partial<Record<(typeof methods)[number], "lowest" | "highest">> = {};
    if (low === high) return ranks;
    for (const [at, method] of methods.entries()) {
      if (costs[at] === low) ranks[method] = "lowest";
      if (costs[at] === high) ranks[method] = "highest";
    }
    return ranks;
  };
  /** The ✦ answer's old `rankSentence` branches, by strict comparison. */
  const rankBranch = ({ fifo, weightedAverage, movingAverage }: InventoryCostingFigures) => {
    const fifoCost = cents(fifo.costOfGoodsSold);
    const others = [weightedAverage, movingAverage].map((m) => cents(m.costOfGoodsSold));
    if (others.every((cost) => fifoCost < cost)) return "uniqueLowest";
    if (others.every((cost) => fifoCost > cost)) return "uniqueHighest";
    return "neither";
  };
  it.each(cases(fa8InventoryCosting, fa8Contrasts))("%s", (_, inputs) => {
    const result = calculateInventoryCosting(inputs);
    if (result.status === "invalid") throw new Error("the inputs are valid");
    const claims = inventoryCostingClaims(result);
    expect(claims.pageRanks).toEqual(costRanks(result));
    expect(claims.fifoPosition).toBe(rankBranch(result));
  });
});

describe("FA-9: the page's old empty journal and ✦'s old net total against inventoryWriteDownClaims", () => {
  it.each(cases(fa9InventoryWriteDown, fa9Contrasts))("%s", (name, inputs) => {
    const result = calculateInventoryWriteDown(inputs);
    if (result.status === "invalid") throw new Error("the inputs are valid");
    const claims = inventoryWriteDownClaims(result);
    expect(claims.noItemAdjusted).toBe(inventoryWriteDownJournal(result.items).length === 0);
    // ✦ said nothing is adjusted whenever the totals were not; D1145 ② corrects the net offset.
    const oldNothingAdjusted = result.totals.adjustment.direction === "none";
    const knownDifference = name === "netOffset";
    expect(claims.netOffset).toBe(knownDifference);
    expect(claims.noItemAdjusted).toBe(oldNothingAdjusted && !knownDifference);
  });
});

describe("FA-10: the page's and ✦'s old loss checks against profitAppropriationClaims", () => {
  // Dividends above the distributable amount are refused; the page shows no steps.
  const { lossForwardDividends: _refused, ...shown } = fa10Contrasts;
  const rows = cases<ProfitAppropriationInputs>(fa10ProfitAppropriation, shown);
  const claimsOf = (inputs: ProfitAppropriationInputs) => {
    const result = calculateProfitAppropriation(inputs);
    if (result.status !== "value") throw new Error(JSON.stringify(result));
    return { result, claims: profitAppropriationClaims(result) };
  };
  it.each(rows)("%s", (_, inputs) => {
    const { result, claims } = claimsOf(inputs);
    expect(claims.lossRecovered).toBe(result.lossRecovered !== "0.00");
    // The page and the demo answer both read the shown sign.
    expect(claims.unrecoveredLoss).toBe(result.availableToInvestors.startsWith("-"));
  });

  it("differs from ✦, which always said a loss was made good, only where none is (D1145 ③)", () => {
    const noneMadeGood = rows.filter(([, inputs]) => !claimsOf(inputs).claims.lossRecovered);
    expect(noneMadeGood.map(([name]) => name)).toEqual([
      "profitForward",
      "lossYear",
      "overRates",
      "roundingPerStep",
    ]);
  });
});

describe("FA-12: the page's and ✦'s old memorandum check against equityMethodClaims", () => {
  it.each(cases(fa12EquityMethod, fa12Contrasts, { widest: fa12Widest }))("%s", (_, inputs) => {
    const result = calculateEquityMethod(inputs);
    if (result.status !== "ok") throw new Error(`${result.status} result`);
    // The page compared with "0.00" and ✦ returned nothing on "0.00": the same expression.
    expect(equityMethodClaims(result).lossUnrecognized).toBe(result.unrecognizedLoss !== "0.00");
  });
});

describe("FA-19: the page's and ✦'s old sign checks against bondPayableClaims", () => {
  /** The page's old `isZero` and `sided`. */
  const pageSide = (amount: string) => {
    if (/^-?0\.00$/u.test(amount)) return "none";
    return amount.startsWith("-") ? "credit" : "debit";
  };
  /** The demo answer's old `isZero` (the unsigned text) and `negative`. */
  const demoSide = (amount: string) => {
    if (amount.replace(/^-/u, "") === "0.00") return "none";
    return amount.startsWith("-") ? "credit" : "debit";
  };
  const rows = cases<BondPayableInputs>(fa19BondPayable, fa19Contrasts, fa19Refusals, fa19Limits, {
    smallest: fa19Smallest,
  });
  it.each(rows)("%s", (_, inputs) => {
    const result = calculateBondPayable(inputs);
    if (result.status === "fieldIssues") throw new Error(JSON.stringify(result.issues));
    if (result.status === "invalid") {
      // The page and ✦ both called only a zero equity component no equity at all.
      const zero = pageSide(result.equityComponent) === "none";
      expect(zero).toBe(demoSide(result.equityComponent) === "none");
      expect(bondPayableClaims(result).equity === "zero").toBe(zero);
      return;
    }
    const claims = bondPayableClaims(result);
    for (const field of ["interestAdjustment", "interestAdjustmentAtConversion"] as const) {
      expect(claims[field]).toBe(pageSide(result[field]));
      expect(claims[field]).toBe(demoSide(result[field]));
    }
  });
});

describe("FA-21: the page's and ✦'s old discount checks against revenueRecognitionClaims", () => {
  const pagePricing = (discount: string) => {
    if (discount === "0.00") return "none";
    return discount.startsWith("-") ? "premium" : "discount";
  };
  /** The demo answer's old `isPositive` first, then the sign. */
  const demoPricing = (discount: string) => {
    if (/[1-9]/u.test(discount) && !discount.startsWith("-")) return "discount";
    return discount.startsWith("-") ? "premium" : "none";
  };
  const rows = cases<RevenueRecognitionInput>(fa21RevenueRecognition, fa21Contrasts);
  it.each(rows)("%s", (_, input) => {
    const result = calculateRevenueRecognition(input);
    if (result.status === "fieldIssues") throw new Error(JSON.stringify(result.issues));
    const { pricing } = revenueRecognitionClaims(result);
    expect(pricing).toBe(pagePricing(result.discount));
    expect(pricing).toBe(demoPricing(result.discount));
  });
});

describe("FA-22: the page's and ✦'s old zero checks against intangibleAssetClaims", () => {
  const rows = cases<IntangibleAssetInput>(fa22IntangibleAsset, fa22Contrasts, {
    largest: fa22Largest,
  });
  it.each(rows)("%s", (_, input) => {
    const result = calculateIntangibleAsset(input);
    if (result.status === "fieldIssues") throw new Error(JSON.stringify(result.issues));
    const claims = intangibleAssetClaims(result);
    // The page's `isZero` and ✦'s `cents(...) === 0n` both compared whole cents.
    expect(claims.assetRecognised).toBe(cents(result.capitalised) !== 0n);
    const test = result.impairment;
    expect(claims.impaired).toBe(test !== null && cents(test.loss) !== 0n);
  });
});
