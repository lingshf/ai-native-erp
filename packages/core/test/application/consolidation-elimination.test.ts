// FAMA-31 (D1046) AC 1–2: FA-13's hand-calculated figures, contrasts 1–7 and the widest context,
// every key and its order; the exact layer of the half-cent case as fractions; and the
// three-field acquisition. The invariants are in consolidation-elimination-invariants.test.ts.
import { describe, expect, it } from "vitest";
import {
  calculateConsolidationElimination,
  consolidationEliminationAcquisition,
  consolidationEliminationAnswerClaims,
  consolidationEliminationExact,
  consolidationWhollyOwned,
} from "@erp/core/contracts/consolidation-elimination";
import {
  consolidationEliminationClaimsInstruction,
  consolidationEliminationInstructions,
} from "../../src/application/ai-interpret-scopes/consolidation-elimination.ts";
import {
  fa13ConsolidationElimination as fa13,
  fa13Contrasts,
  fa13Refusals,
  fa13Widest,
} from "@erp/core/textbook";

const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? (a < 0n ? -a : a) : gcd(b, a % b));
/** Millionths of a currency unit as a reduced fraction of a unit. */
const fraction = (millionths: bigint) => {
  const divisor = gcd(millionths, 1_000_000n);
  return { n: millionths / divisor, d: 1_000_000n / divisor };
};
const json = (value: unknown) => JSON.stringify(value);

describe("FA-13 consolidation eliminations", () => {
  it("matches every hand-calculated figure and entry line, keys in order", () => {
    const result = calculateConsolidationElimination(fa13.inputs);
    expect(result).toEqual(fa13.expected);
    expect(json(result)).toBe(json(fa13.expected));
  });

  it.each(Object.entries(fa13Contrasts))("matches the %s contrast in every key", (_, contrast) => {
    expect(json(calculateConsolidationElimination(contrast.inputs))).toBe(json(contrast.expected));
  });

  it("matches the widest context: six entries, entries 3 and 4 with four lines each", () => {
    const result = calculateConsolidationElimination(fa13Widest.inputs);
    expect(json(result)).toBe(json(fa13Widest.expected));
    if (result.status !== "ok") return;
    expect(result.entries.map(({ lines }) => lines.length)).toEqual([2, 2, 4, 4, 2, 2]);
  });

  it("refuses contrast 5 with exactly the bargain purchase", () => {
    expect(calculateConsolidationElimination(fa13Refusals.bargain.inputs)).toStrictEqual({
      status: "invalid",
      issues: [{ path: [], code: "bargain_purchase" }],
    });
  });

  it("refuses contrast 6 with both broken rules, in order, and nothing else", () => {
    const result = calculateConsolidationElimination(fa13Refusals.twoRules.inputs);
    expect(result).toStrictEqual({
      status: "invalid",
      issues: [
        { path: [], code: "intra_sale_at_loss" },
        { path: [], code: "negative_subsidiary_equity" },
      ],
    });
    expect(Object.keys(result)).toEqual(["status", "issues"]);
  });

  it("lists all three whole-set rules when every one is broken", () => {
    const { inputs } = fa13Refusals.twoRules;
    expect(calculateConsolidationElimination({ ...inputs, cost: "7000000.00" })).toEqual({
      status: "invalid",
      issues: ["bargain_purchase", "intra_sale_at_loss", "negative_subsidiary_equity"].map(
        (code) => ({ path: [], code }),
      ),
    });
  });

  it("shows the acquisition from its three fields alone, equal to the full result's", () => {
    const { cost, ownershipPercent, subsidiaryOpeningEquity } = fa13.inputs;
    expect(
      consolidationEliminationAcquisition({ cost, ownershipPercent, subsidiaryOpeningEquity }),
    ).toEqual({
      shareOfNetAssets: "8000000.00",
      goodwill: "1000000.00",
      nciAtAcquisition: "2000000.00",
    });
    for (const partial of [
      { cost: "0", ownershipPercent, subsidiaryOpeningEquity },
      { cost: "7000000.00", ownershipPercent, subsidiaryOpeningEquity },
    ])
      expect(consolidationEliminationAcquisition(partial)).toBeUndefined();
  });
});

describe("FA-13 precision", () => {
  it("case 4, exact layer: A0 3/40, A1 9/100, dividend 9/200, unrealized 1/200", () => {
    const { exact } = consolidationEliminationExact(fa13Contrasts.halfCent.inputs);
    expect(fraction(exact.shareAtAcquisition)).toEqual({ n: 3n, d: 40n });
    expect(fraction(exact.shareAfterIncome)).toEqual({ n: 9n, d: 100n });
    expect(fraction(exact.dividendShare)).toEqual({ n: 9n, d: 200n });
    expect(fraction(exact.unrealizedProfit)).toEqual({ n: 1n, d: 200n });
  });

  it("case 4, public layer: shares round on the accumulated balance, half away from zero", () => {
    expect(calculateConsolidationElimination(fa13Contrasts.halfCent.inputs)).toMatchObject({
      shareOfNetAssets: "0.08", // A0
      incomeShare: "0.01", // A1 0.09 − A0 0.08, not round(0.015) = 0.02
      dividendShare: "0.05",
      nciEnding: "0.02",
      unrealizedProfit: "0.01",
      attributableToParent: "0.00",
    });
  });

  it("case 7: the ending non-controlling interest is 0.00 when the equity is zero", () => {
    const exact = consolidationEliminationExact(fa13Contrasts.zeroEnding.inputs);
    expect(exact.subsidiaryEndingEquity).toBe(0n);
    expect(exact.nciEnding).toBe(0n);
  });
});

type Inputs = typeof fa13.inputs;
const claimsOf = (inputs: Inputs) => {
  const result = calculateConsolidationElimination(inputs);
  if (result.status !== "ok") throw new Error(JSON.stringify(result));
  return consolidationEliminationAnswerClaims(result);
};
const instructionOf = (inputs: Inputs) =>
  consolidationEliminationClaimsInstruction(claimsOf(inputs), consolidationWhollyOwned(inputs));

// AUDIT-05 (D1152, FA13-3, FA13-5, FA13-6): the adjusting and eliminating entries the result has.
describe("FA-13 answer claims (AUDIT-05)", () => {
  const incomeOnly = { ...fa13.inputs, subsidiaryDividends: "0.00" };
  const dividendOnly = { ...fa13.inputs, subsidiaryNetIncome: "0.00" };
  const nothing = { ...fa13.inputs, subsidiaryNetIncome: "0.00", subsidiaryDividends: "0.00" };

  it("reads the adjustment to the equity method from the two adjusting entries", () => {
    expect(claimsOf(fa13.inputs).costToEquity).toBe("both");
    expect(claimsOf({ ...fa13.inputs, subsidiaryDividends: "1500000.00" }).costToEquity).toBe(
      "both",
    );
    expect(claimsOf(fa13Contrasts.loss.inputs).costToEquity).toBe("incomeOnly");
    expect(
      claimsOf({ ...fa13Contrasts.loss.inputs, subsidiaryDividends: "100000.00" }).costToEquity,
    ).toBe("both");
    expect(claimsOf(incomeOnly).costToEquity).toBe("incomeOnly");
    expect(claimsOf(dividendOnly).costToEquity).toBe("dividendOnly");
    expect(claimsOf(nothing).costToEquity).toBe("none");
  });

  it("reads the income elimination from its lines", () => {
    expect(claimsOf(fa13.inputs).incomeElimination).toBe("incomeAndDistributions");
    expect(claimsOf(incomeOnly).incomeElimination).toBe("incomeOnly");
    expect(claimsOf(dividendOnly).incomeElimination).toBe("distributionsOnly");
    expect(claimsOf(nothing).incomeElimination).toBe("none");
  });

  it("finds the intra-group sale and the unrealized profit only when they exist", () => {
    expect(claimsOf(fa13.inputs)).toMatchObject({
      investmentElimination: true,
      intraSales: true,
      unrealizedProfit: true,
    });
    expect(claimsOf(fa13Contrasts.noIntraGroup.inputs)).toMatchObject({
      intraSales: false,
      unrealizedProfit: false,
    });
    expect(claimsOf({ ...fa13.inputs, unsoldPercent: "0.00" })).toMatchObject({
      intraSales: true,
      unrealizedProfit: false,
    });
  });

  it("asks only for the adjustment and the entries the result has", () => {
    const sample = instructionOf(fa13.inputs);
    expect(sample).toContain("first adjusted to the equity method");
    expect(sample).toContain("the investment income against the distributions");
    expect(sample).toContain("the intra-group sale eliminated in full");
    expect(sample).toContain("`unrealizedProfit`");
    const none = instructionOf({
      ...fa13Contrasts.noIntraGroup.inputs,
      subsidiaryNetIncome: "0.00",
      subsidiaryDividends: "0.00",
    });
    expect(none).toContain("needs no adjusting entry");
    expect(none).not.toContain("first adjusted");
    expect(none).not.toContain("distributions");
    expect(none).not.toContain("intra-group sale");
    expect(none).not.toContain("unrealizedProfit");
    expect(none).toContain("Say nothing of any other entry.");
    expect(instructionOf(incomeOnly)).toContain("no dividend was declared, so none is reversed");
    expect(instructionOf(incomeOnly)).toContain("with no distributions to offset");
    expect(instructionOf(dividendOnly)).toContain("no investment income is recognised");
    expect(instructionOf(dividendOnly)).toContain(
      "the distributions taken out of retained earnings",
    );
  });

  // #905 review: the income line, not the parent's share, decides how the entry is described.
  it("reads the income line's account and direction", () => {
    const nciLoss = {
      ...incomeOnly,
      subsidiaryOpeningEquity: "10000000.03",
      subsidiaryNetIncome: "-0.01",
      intraSales: "0.00",
      intraCost: "0.00",
      unsoldPercent: "0.00",
    };
    expect(claimsOf(fa13.inputs)).toMatchObject({
      incomeAccount: "investmentIncome",
      incomeLoss: false,
    });
    expect(claimsOf(nciLoss)).toMatchObject({
      incomeElimination: "incomeOnly",
      incomeAccount: "nciIncome",
      incomeLoss: true,
    });
    expect(claimsOf(fa13Contrasts.loss.inputs).incomeLoss).toBe(true);
    expect(claimsOf(dividendOnly).incomeAccount).toBe("none");
    const instruction = instructionOf(nciLoss);
    expect(instruction).toContain(
      "the loss taken out of retained earnings, with no distributions to offset (do not call the loss income)",
    );
    expect(instruction).not.toContain("investment income");
    expect(
      instructionOf({ ...fa13Contrasts.loss.inputs, subsidiaryDividends: "100000.00" }),
    ).toContain("the loss and the distributions, both taken out of retained earnings");
    expect(
      instructionOf({
        ...nciLoss,
        subsidiaryOpeningEquity: "10000000.02",
        subsidiaryNetIncome: "0.01",
      }),
    ).toContain("the `nciIncome` (there is no investment income) carried to retained earnings");
  });
});

// AUDIT-11 (D1160, FA13-7): a wholly owned subsidiary has no non-controlling figure to name.
describe("FA-13 wholly owned (AUDIT-11)", () => {
  const wholly = fa13Contrasts.whollyOwned.inputs;
  const SPLIT =
    "Quote `consolidatedNetIncome` and its split into `attributableToParent` and `nciIncome`; 少数股东的数由总额减母公司份额得到 (each non-controlling figure is the total less the parent's share).";
  const ALL_PARENT =
    "The subsidiary is wholly owned: there is no non-controlling interest. Quote `consolidatedNetIncome` as all attributable to the parent and name no non-controlling figure.";

  it("is wholly owned only at 100 %, whatever the spelling", () => {
    for (const percent of ["100", "100.0", "100.00"])
      expect(consolidationWhollyOwned({ ownershipPercent: percent })).toBe(true);
    for (const percent of ["99.99", "80.00", "50.01"])
      expect(consolidationWhollyOwned({ ownershipPercent: percent })).toBe(false);
  });

  it("names no non-controlling figure for a wholly owned subsidiary", () => {
    for (const ownershipPercent of ["100", "100.0", "100.00"]) {
      const instruction = instructionOf({ ...wholly, ownershipPercent });
      expect(instruction).toContain(`${ALL_PARENT} Say nothing of any other entry.`);
      expect(instruction).toContain("(`subsidiaryEndingEquity`)");
      expect(instruction).toContain("the investment income against the distributions;");
      for (const absent of ["nciEnding", "nciIncome", "non-controlling figure is"])
        expect(instruction).not.toContain(absent);
    }
  });

  it("keeps the split below 100 %, after the walk through the entries", () => {
    for (const inputs of [fa13.inputs, { ...wholly, ownershipPercent: "99.99" }]) {
      const instruction = instructionOf(inputs);
      expect(instruction).toContain(`${SPLIT} Say nothing of any other entry.`);
      expect(instruction).toContain("(`subsidiaryEndingEquity`, `nciEnding`)");
      expect(instruction).toContain(
        "the investment income against the distributions (`nciIncome`)",
      );
      expect(instruction).not.toContain(ALL_PARENT);
    }
  });

  it("leaves the net income split out of the fixed instruction", () => {
    expect(consolidationEliminationInstructions).toContain(
      "Each parent share is rounded to the cent on the accumulated balance, so never multiply or subtract shown values.",
    );
    for (const moved of ["its split into", "less the parent's share", "consolidatedNetIncome"])
      expect(consolidationEliminationInstructions).not.toContain(moved);
  });
});
