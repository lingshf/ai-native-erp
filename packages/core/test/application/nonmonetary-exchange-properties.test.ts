// FAMA-62 (D1240) AC 1–2: over 20,000 seeded random inputs (seed 62) the page's result equals an
// independent oracle written from the task book's formulas: the boot-ratio rule decided as the
// fraction P/(P + F) or R/F against 1/4 (cross-multiplied, not as 3P < F), the carrying-cost rule,
// both columns, the cut-down ratio and the claims. Every entry preview balances, has no zero line,
// and its total is max(F, C) + P + T at fair value or C + P + T at carrying amount.
import type { NonmonetaryExchangeInput } from "@erp/core/application";
import { calculateNonmonetaryExchange } from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { seededGenerator } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
const RUNS = 20_000;
const MAX_AMOUNT = 99_999_999_999n;

const yuan = (cents: bigint): string =>
  cents < 0n ? `-${yuan(-cents)}` : `${cents / 100n}.${String(cents % 100n).padStart(2, "0")}`;
const cents = (text: string) => BigInt(text.replace(".", ""));
const max = (a: bigint, b: bigint) => (a > b ? a : b);

/** low..high: often small, so equal and near-equal amounts are reached, sometimes a bound. */
function between(next: Next, low: bigint, high: bigint): bigint {
  const pick = next(10n);
  if (pick === 0n) return low;
  if (pick === 1n) return high;
  const scale = 10n ** (1n + next(BigInt(String(high).length)));
  return low + next((high - low < scale ? high - low : scale) + 1n);
}

/** A field-valid input; some break a whole-set rule. */
function randomInput(next: Next): NonmonetaryExchangeInput {
  const fairValue = between(next, 1n, MAX_AMOUNT);
  const common = {
    fairValueBasis: next(2n) === 0n ? "yes" : "no",
    carryingAmount: yuan(between(next, 1n, MAX_AMOUNT)),
    fairValue: yuan(fairValue),
    fees: yuan(between(next, 0n, 9_999_999_999n)),
  } as const;
  const direction = (["none", "paid", "received"] as const)[Number(next(3n))];
  if (direction === "none") return { ...common, bootDirection: "none" };
  const quarter = fairValue / (direction === "paid" ? 3n : 4n) + 1n;
  return { ...common, bootDirection: direction, boot: yuan(between(next, 1n, quarter)) };
}

/** The task book's formulas (D1240): the rules, or every shown figure and both claims. */
function oracle(input: NonmonetaryExchangeInput) {
  const [c, f, t] = [input.carryingAmount, input.fairValue, input.fees].map(cents);
  const boot = input.bootDirection === "none" ? 0n : cents(input.boot);
  const [p, r] = input.bootDirection === "paid" ? [boot, 0n] : [0n, boot];
  const [numerator, denominator] = input.bootDirection === "paid" ? [p, p + f] : [r, f];
  const codes = [];
  if (!(4n * numerator < denominator)) codes.push("boot_ratio_at_least_25");
  const atFair = { cost: f + p - r + t, gain: f - c };
  const atCarrying = { cost: c + p - r + t, gain: 0n };
  if (input.fairValueBasis === "no" && atCarrying.cost <= 0n)
    codes.push("carrying_cost_not_positive");
  if (codes.length) return { status: "invalid", issues: codes.map((code) => ({ path: [], code })) };
  const fair = input.fairValueBasis === "yes";
  const [chosen, other] = fair ? [atFair, atCarrying] : [atCarrying, atFair];
  const points = (10_000n * numerator) / denominator;
  const gainLoss = chosen.gain === 0n ? "none" : chosen.gain > 0n ? "gain" : "loss";
  return {
    status: "calculated",
    basis: fair ? "fairValue" : "carryingAmount",
    bootRatio: `${yuan(points)}%`,
    cost: yuan(chosen.cost),
    gain: yuan(chosen.gain),
    alternative: other.cost > 0n ? { cost: yuan(other.cost), gain: yuan(other.gain) } : null,
    claims: { basis: fair ? "fairValue" : "carryingAmount", gainLoss },
  };
}

const next = seededGenerator(62);
const inputs = Array.from({ length: RUNS }, () => randomInput(next));
const results = inputs.map((input) => [input, calculateNonmonetaryExchange(input)] as const);

describe("FA-31 properties over 20,000 seeded inputs", () => {
  it("each input: the oracle's rules or figures and claims, keys in order", () => {
    for (const [index, [input, result]] of results.entries()) {
      const { entries: _, total: __, ...shown } = result as Record<string, unknown>;
      expect(JSON.stringify(shown), `input #${index} ${JSON.stringify(input)}`).toBe(
        JSON.stringify(oracle(input)),
      );
    }
  });

  it("both outcomes are reached: some inputs break a rule, most calculate", () => {
    const invalid = results.filter(([, result]) => result.status === "invalid").length;
    expect(invalid).toBeGreaterThan(RUNS / 50);
    expect(invalid).toBeLessThan(RUNS / 2);
  });

  it("each entry balances without zero lines; its total is max(F, C) + P + T or C + P + T", () => {
    for (const [index, [input, result]] of results.entries()) {
      if (result.status !== "calculated") continue;
      const at = `input #${index} ${JSON.stringify(input)}`;
      const sum = (side: string) =>
        result.entries.filter((l) => l.side === side).reduce((s, l) => s + cents(l.amount), 0n);
      const [c, f, t] = [input.carryingAmount, input.fairValue, input.fees].map(cents);
      const p = input.bootDirection === "paid" ? cents(input.boot) : 0n;
      const base = input.fairValueBasis === "yes" ? max(f, c) : c;
      expect([sum("debit"), sum("credit")], at).toEqual([base + p + t, base + p + t]);
      expect(cents(result.total), at).toBe(base + p + t);
      expect(
        result.entries.every(({ amount }) => cents(amount) > 0n),
        at,
      ).toBe(true);
    }
  });
});
