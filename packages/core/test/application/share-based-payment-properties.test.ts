// FAMA-58 (D1217) AC 1–2: over 20,000 seeded random inputs (seed 58) the page's figures equal an
// independent oracle written from the task book's formulas, and the claims follow the exact
// expenses and counts. The identities hold exactly: ΣE_k = C_n = FV × Q × V_n, cash + transfer =
// share capital + premium, and the remaining capital reserve is never negative.
import type { ShareBasedPaymentInput } from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { figuresOf } from "../support/share-based-payment.ts";
import { seededGenerator } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
const RUNS = 20_000;

/** n / d rounded half away from zero, d > 0; written apart from exact-decimal.ts. */
function nearest(n: bigint, d: bigint): bigint {
  const magnitude = (2n * (n < 0n ? -n : n) + d) / (2n * d);
  return n < 0n ? -magnitude : magnitude;
}
const yuan = (cents: bigint): string =>
  cents < 0n ? `-${yuan(-cents)}` : `${cents / 100n}.${String(cents % 100n).padStart(2, "0")}`;
/** "12.3", "-5" or "0.01" in cents. */
function cents(text: string): bigint {
  const [whole, part = ""] = text.replace("-", "").split(".");
  const units = BigInt(whole) * 100n + BigInt(part.padEnd(2, "0"));
  return text.startsWith("-") ? -units : units;
}

/** low..high: often small, so the rounding cents are reached, sometimes a bound. */
function between(next: Next, low: bigint, high: bigint): bigint {
  const pick = next(10n);
  if (pick === 0n) return low;
  if (pick === 1n) return high;
  const scale = 10n ** (1n + next(BigInt(String(high).length)));
  return low + next((high - low < scale ? high - low : scale) + 1n);
}

/** A valid input: L rises, each P_k is from L_k to G, M ≤ V_n and X + FV ≥ par when M > 0. */
function randomInput(next: Next): ShareBasedPaymentInput {
  const years = Number(1n + next(5n));
  const grantees = between(next, 1n, 10_000n);
  const left: bigint[] = [];
  for (let at = 0; at < years; at++) left.push(between(next, left.at(-1) ?? 0n, grantees));
  const expected = left.slice(0, -1).map((low) => between(next, low, grantees));
  const fairValue = between(next, 1n, 9_999_999n);
  const persons = between(next, 0n, grantees - (left.at(-1) ?? 0n));
  const exercisePrice = between(next, 0n, 9_999_999n);
  const parCap = persons > 0n ? exercisePrice + fairValue : 10_000n;
  return {
    fairValue: yuan(fairValue),
    optionsPerPerson: String(between(next, 1n, 100_000n)),
    grantees: String(grantees),
    vestingYears: String(years),
    left: left.map(String),
    expected: expected.map(String),
    exercisePrice: yuan(exercisePrice),
    parValue: yuan(between(next, 1n, parCap < 10_000n ? parCap : 10_000n)),
    exercisedPersons: String(persons),
  };
}

/** The task book's formulas (D1217 ②), in cents. */
function oracle(input: ShareBasedPaymentInput) {
  const fv = cents(input.fairValue);
  const q = BigInt(input.optionsPerPerson);
  const g = BigInt(input.grantees);
  const n = BigInt(input.vestingYears);
  const vesting = input.left.map((last, at) => g - BigInt(input.expected[at] ?? last));
  const cumulative = vesting.map((v, at) => nearest(fv * q * v * BigInt(at + 1), n));
  const expenses = cumulative.map((c, at) => c - (at === 0 ? 0n : cumulative[at - 1]));
  const m = BigInt(input.exercisedPersons);
  const vested = vesting.at(-1) as bigint;
  const shares = m * q;
  const [cash, transfer, capital] = [cents(input.exercisePrice), fv, cents(input.parValue)].map(
    (price) => price * shares,
  );
  const total = cumulative.at(-1) as bigint;
  return {
    years: vesting.map((v, at) => ({
      year: at + 1,
      vesting: Number(v),
      cumulative: yuan(cumulative[at]),
      expense: yuan(expenses[at]),
    })),
    vested: Number(vested),
    totalExpense: yuan(total),
    exercise:
      m === 0n
        ? null
        : {
            shares: String(shares),
            cash: yuan(cash),
            transfer: yuan(transfer),
            shareCapital: yuan(capital),
            premium: yuan(cash + transfer - capital),
            remaining: yuan(total - transfer),
          },
    claims: {
      reversal: expenses.some((e) => e < 0n) ? "some" : "none",
      exercise: m === 0n ? "none" : m === vested ? "full" : "partial",
    },
  };
}

const next = seededGenerator(58);
const inputs = Array.from({ length: RUNS }, () => randomInput(next));

describe("FA-29 properties over 20,000 seeded inputs", () => {
  it("each input: the oracle's figures and claims, keys in order", () => {
    inputs.forEach((input, index) => {
      const expected = oracle(input);
      expect(figuresOf(input), `input #${index} ${JSON.stringify(input)}`).toEqual({
        status: "calculated",
        ...expected,
      });
    });
  });

  it("each input: ΣE = C_n = FV × Q × V_n, cash + transfer = capital + premium, reserve ≥ 0", () => {
    for (const [index, input] of inputs.entries()) {
      const at = `input #${index} ${JSON.stringify(input)}`;
      const figures = figuresOf(input);
      const sum = figures.years.reduce((acc, { expense }) => acc + cents(expense), 0n);
      const cost = cents(input.fairValue) * BigInt(input.optionsPerPerson) * BigInt(figures.vested);
      expect([sum, cents(figures.totalExpense)], at).toEqual([cost, cost]);
      if (!figures.exercise) continue;
      const { cash, transfer, shareCapital, premium, remaining } = figures.exercise;
      expect(cents(cash) + cents(transfer), at).toBe(cents(shareCapital) + cents(premium));
      expect([cents(premium) >= 0n, cents(remaining) >= 0n], at).toEqual([true, true]);
    }
  });
});
