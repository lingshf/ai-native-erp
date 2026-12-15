// FAMA-59 (D1225) AC 1–2: over 20,000 seeded random inputs (seed 59) the page's figures equal an
// independent oracle written from the task book's formulas, and the claims follow the signs of
// the exact gains. Every entry preview balances, has no zero line, and the identities hold
// exactly: cost = F + T, carrying + creditor gain = F, share capital + premium = N × S.
import type { DebtRestructuringInput } from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { figuresOf } from "../support/debt-restructuring.ts";
import { seededGenerator } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
const RUNS = 20_000;
const MAX_AMOUNT = 99_999_999_999n;

const yuan = (cents: bigint): string =>
  cents < 0n ? `-${yuan(-cents)}` : `${cents / 100n}.${String(cents % 100n).padStart(2, "0")}`;
/** "12.3", "-5" or "0.01" in cents. */
function cents(text: string): bigint {
  const [whole, part = ""] = text.replace("-", "").split(".");
  const units = BigInt(whole) * 100n + BigInt(part.padEnd(2, "0"));
  return text.startsWith("-") ? -units : units;
}
const sign = (value: bigint) => (value === 0n ? "none" : value > 0n ? "gain" : "loss");

/** low..high: often small, so equal and near-equal amounts are reached, sometimes a bound. */
function between(next: Next, low: bigint, high: bigint): bigint {
  const pick = next(10n);
  if (pick === 0n) return low;
  if (pick === 1n) return high;
  const scale = 10n ** (1n + next(BigInt(String(high).length)));
  const span = high - low;
  if (span < scale) return low + next(span + 1n);
  return low + next(scale + 1n);
}

/** A valid input: A ≤ B, F ≤ B and, for shares, P ≤ S. */
function randomInput(next: Next): DebtRestructuringInput {
  const balance = between(next, 1n, MAX_AMOUNT);
  const claim = {
    balance: yuan(balance),
    allowance: yuan(between(next, 0n, balance)),
    fairValue: yuan(between(next, 1n, balance)),
    fees: yuan(between(next, 0n, 9_999_999_999n)),
  };
  if (next(2n) === 0n) {
    return { method: "asset", ...claim, inventoryCarrying: yuan(between(next, 1n, MAX_AMOUNT)) };
  }
  const sharePrice = between(next, 1n, 9_999_999n);
  return {
    method: "equity",
    ...claim,
    shares: String(between(next, 1n, 1_000_000_000n)),
    parValue: yuan(between(next, 1n, sharePrice < 10_000n ? sharePrice : 10_000n)),
    sharePrice: yuan(sharePrice),
  };
}

/** The debtor's figures by the task book's formulas, in cents. */
function debtorOracle(input: DebtRestructuringInput, balance: bigint) {
  if (input.method === "asset") return { gain: balance - cents(input.inventoryCarrying) };
  const shares = BigInt(input.shares);
  const fairValue = shares * cents(input.sharePrice);
  const shareCapital = shares * cents(input.parValue);
  return { fairValue, shareCapital, premium: fairValue - shareCapital, gain: balance - fairValue };
}

/** The task book's formulas (D1225 ②): every figure and both claims, in key order. */
function oracle(input: DebtRestructuringInput) {
  const [b, a, f, t] = [input.balance, input.allowance, input.fairValue, input.fees].map(cents);
  const creditorGain = f - (b - a);
  const debtor = debtorOracle(input, b);
  return {
    status: "calculated",
    method: input.method,
    creditor: { carrying: yuan(b - a), cost: yuan(f + t), gain: yuan(creditorGain) },
    debtor: Object.fromEntries(Object.entries(debtor).map(([key, value]) => [key, yuan(value)])),
    claims: { creditor: sign(creditorGain), debtor: sign(debtor.gain) },
  };
}

const next = seededGenerator(59);
const inputs = Array.from({ length: RUNS }, () => randomInput(next));

describe("FA-30 properties over 20,000 seeded inputs", () => {
  it("each input: the oracle's figures and claims, keys in order", () => {
    inputs.forEach((input, index) => {
      const { entries: _, ...figures } = figuresOf(input);
      expect(JSON.stringify(figures), `input #${index} ${JSON.stringify(input)}`).toBe(
        JSON.stringify(oracle(input)),
      );
    });
  });

  it("each input: balanced entries without zero lines, cost = F + T, capital + premium = N × S", () => {
    for (const [index, input] of inputs.entries()) {
      const at = `input #${index} ${JSON.stringify(input)}`;
      const { creditor, debtor, entries } = figuresOf(input);
      for (const lines of [entries.creditor, entries.debtor]) {
        const total = (side: string) =>
          lines.filter((l) => l.side === side).reduce((sum, l) => sum + cents(l.amount), 0n);
        expect(total("debit"), at).toBe(total("credit"));
        expect(
          lines.every(({ amount }) => cents(amount) > 0n),
          at,
        ).toBe(true);
      }
      expect(cents(creditor.cost), at).toBe(cents(input.fairValue) + cents(input.fees));
      expect(cents(creditor.carrying) + cents(creditor.gain), at).toBe(cents(input.fairValue));
      if (input.method === "equity" && "premium" in debtor) {
        const issued = BigInt(input.shares) * cents(input.sharePrice);
        expect(cents(debtor.shareCapital) + cents(debtor.premium), at).toBe(issued);
      }
    }
  });
});
