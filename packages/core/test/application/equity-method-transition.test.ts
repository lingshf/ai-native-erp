// FAMA-86 (D1331) AC 1 and 3: FA-42's hand-calculated sample and contrasts a–k, k2, r1′, r2′,
// r4′ and w1–w3 in every key and its order (each title names the mistake its case catches); the
// table's relations on every case (DC + RC = C0, AC = RC + RE + SC + SO, RE = SR + UP, IY = G +
// SC, BA = max(RS − RC, 0), AC ≥ 0 and 20 ≤ p1 ≤ 50); the six roundings half away from zero (k:
// 3,000,000.005 → 3,000,000.01, k2: −0.005 → −0.01); the whole-set rules r1–r4 against r1′, r2′
// and r4′, `remaining_still_control` before `remaining_below_influence` before `excess_loss` and
// only the first reported; and the widest figures. The claims are in
// equity-method-transition-claims.test.ts.
import {
  calculateEquityMethodTransition as calculate,
  type EquityMethodTransitionFigures,
  type EquityMethodTransitionInput,
} from "@erp/core/application";
import {
  type EquityMethodTransitionContrast,
  fa42Contrasts as contrasts,
  fa42EquityMethodTransition as fa42,
  fa42RuleBreaks,
  withFa42,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";

type Name = "sample" | keyof typeof contrasts;
const guards: Record<Name, string> = {
  sample: "sample: 40% kept, cost above the share is goodwill, the sale a gain",
  noDifference: "a: cost equal to the share, no difference",
  bargain: "b: cost below the share, raised through retained earnings",
  noDisposalGain: "c: proceeds equal to the carrying amount sold, no gain",
  disposalLoss: "d: proceeds below the carrying amount sold, a loss",
  noDifferenceNoGain: "e: no difference and no gain",
  noDifferenceLoss: "f: no difference and a loss",
  bargainNoGain: "g: a bargain and no gain",
  bargainLoss: "h: a bargain and a loss",
  investeeLosses: "i: investee losses and an OCI decrease give negative shares",
  noReserve: "j: a zero reserve rate leaves all in undistributed profit",
  halfCentUp: "k: DC 3,000,000.005 rounds half away from zero to 3,000,000.01",
  negativeHalfCent: "k2: this year's share −0.005 rounds away from zero to −0.01",
  influenceEdge: "r1′: exactly 20.00% kept is still significant influence",
  controlEdge: "r2′: exactly 50.00% kept is no longer control",
  zeroCarryingAmount: "r4′: an adjusted carrying amount of exactly zero is legal",
  w1: "w1: the widest carrying amount",
  w2: "w2: the widest investment income",
  w3: "w3: the widest negative investment income",
};
const cases = [["sample", fa42], ...Object.entries(contrasts)].map(
  ([name, example]) => [guards[name as Name], example] as const,
) as [string, EquityMethodTransitionContrast][];

/** "-10.00", "500" → whole hundredths; the contrasts type some inputs without places. */
function cents(text: string) {
  const negative = text.startsWith("-");
  const [whole = "", fraction = ""] = text.replace(/^-/u, "").split(".");
  const value = BigInt(whole + fraction.padEnd(2, "0"));
  return negative ? -value : value;
}
/** "-1000000000.00" → "−1,000,000,000.00", as the page groups digits and writes a minus. */
const grouped = (value: string) =>
  value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",").replace(/^-/u, "\u2212");

function figuresOf(input: EquityMethodTransitionInput): EquityMethodTransitionFigures {
  const result = calculate(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

describe("FA-42 cost method to equity method", () => {
  it.each(cases)("%s: every hand-calculated figure, keys in order", (_, example) => {
    expect(JSON.stringify(calculate(example.inputs))).toBe(JSON.stringify(example.expected));
  });

  it("the result's keys in order", () => {
    expect(Object.keys(figuresOf(fa42.inputs))).toEqual([
      "status",
      "remainingPercent",
      "disposedCarryingAmount",
      "disposalGain",
      "remainingCost",
      "retainedFairShare",
      "costLessShare",
      "costAdjustment",
      "priorShare",
      "currentShare",
      "ociShare",
      "adjustedCarryingAmount",
      "retainedEarningsAdjustment",
      "surplusReserve",
      "undistributedProfit",
      "investmentIncome",
      "claims",
    ]);
  });

  it.each(cases)("%s: the table's relations hold", (_, { inputs }) => {
    const got = figuresOf(inputs);
    const [dc, g, rc, rs] = [
      got.disposedCarryingAmount,
      got.disposalGain,
      got.remainingCost,
      got.retainedFairShare,
    ].map(cents) as [bigint, bigint, bigint, bigint];
    const [ba, sp, sc, so] = [
      got.costAdjustment,
      got.priorShare,
      got.currentShare,
      got.ociShare,
    ].map(cents) as [bigint, bigint, bigint, bigint];
    const [ac, re, sr, up] = [
      got.adjustedCarryingAmount,
      got.retainedEarningsAdjustment,
      got.surplusReserve,
      got.undistributedProfit,
    ].map(cents) as [bigint, bigint, bigint, bigint];
    expect(dc + rc).toBe(cents(inputs.originalCost));
    expect(g).toBe(cents(inputs.disposalProceeds) - dc);
    expect(cents(got.costLessShare)).toBe(rc - rs);
    expect(ba).toBe(rs > rc ? rs - rc : 0n);
    expect(re).toBe(ba + sp);
    expect(ac).toBe(rc + re + sc + so);
    expect(re).toBe(sr + up);
    expect(cents(got.investmentIncome)).toBe(g + sc);
    expect(ac >= 0n).toBe(true);
    const p1 = cents(got.remainingPercent);
    expect(p1 >= 2_000n && p1 <= 5_000n).toBe(true);
  });

  it("k and k2: each figure rounds once, half away from zero", () => {
    expect(figuresOf(contrasts.halfCentUp.inputs).disposedCarryingAmount).toBe("3000000.01");
    expect(figuresOf(contrasts.negativeHalfCent.inputs).currentShare).toBe("-0.01");
    const positive = withFa42({ disposedPercent: "35.00", currentProfit: "0.02" });
    expect(figuresOf(positive).currentShare).toBe("0.01");
  });

  it("w1–w3: the widest figures, 16 and 17 characters grouped", () => {
    const widest = [
      figuresOf(contrasts.w1.inputs).adjustedCarryingAmount,
      figuresOf(contrasts.w2.inputs).investmentIncome,
      figuresOf(contrasts.w3.inputs).investmentIncome,
    ].map(grouped);
    expect(widest).toEqual(["2,499,800,039.98", "999,999,999.99", "\u22121,000,000,000.00"]);
    expect(widest.map((text) => text.length)).toEqual([16, 14, 17]);
  });
});

describe("FA-42 whole-set rules (cases r1–r4)", () => {
  it.each(fa42RuleBreaks.map((example) => [JSON.stringify(example.inputs), example] as const))(
    "%s: the first rule broken, no figures",
    (_, { inputs, issues }) => {
      expect(calculate(inputs)).toEqual({
        status: "invalid",
        issues: issues.map((code) => ({ path: [], code })),
      });
    },
  );

  const rule = (change: Parameters<typeof withFa42>[0]) => {
    const result = calculate(withFa42(change));
    return result.status === "invalid" ? result.issues.map(({ code }) => code) : [];
  };

  it.each([
    [
      "r1′/r1: 20.00% kept",
      { disposedPercent: "40" },
      { disposedPercent: "40.01" },
      "remaining_below_influence",
    ],
    [
      "r2′/r2: 50.00% kept",
      { originalPercent: "70" },
      { originalPercent: "70.01" },
      "remaining_still_control",
    ],
    [
      "r4′/r4: the adjusted carrying amount",
      { priorProfit: "-10400000" },
      { priorProfit: "-10401000" },
      "excess_loss",
    ],
  ] as const)("%s: the edge is legal, one step past breaks %s", (_, legal, broken, code) => {
    expect([rule(legal), rule(broken)]).toEqual([[], [code]]);
  });

  it("r3: a full disposal keeps nothing, below influence", () => {
    expect(rule({ disposedPercent: "60" })).toEqual(["remaining_below_influence"]);
  });

  it("only the first: still control, then below influence, before an excess loss", () => {
    expect(rule({ originalPercent: "70.01", priorProfit: "-99999999" })).toEqual([
      "remaining_still_control",
    ]);
    expect(rule({ disposedPercent: "40.01", priorProfit: "-99999999" })).toEqual([
      "remaining_below_influence",
    ]);
  });
});
