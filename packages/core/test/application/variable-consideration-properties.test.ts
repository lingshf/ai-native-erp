// FAMA-90 (D1340) AC 1 and 3: over 20,000 seeded random inputs (seed 90: often an end of a range,
// one in ten probability sets off 100% by a hundredth, one in five with two equal probabilities,
// sometimes on one shared amount) the page's result equals an independent oracle written from the
// task book's formulas in ten-thousandths of a cent — each row and E rounded once, half away from
// zero — the figures and both claims, or the first whole-set rule broken (`probability_sum`, then
// `most_likely_tie`). On every result: included + constrained = X, T = F + included, included ≤ C,
// the three shown rows within 0.01 of the shown E; every figure is at most 16 characters grouped.
// Both methods × all six claim combinations and both rules occur. Nothing in the calculation
// rounds by floating point: no toFixed, parseFloat, Math or **.
import {
  calculateVariableConsideration as calculate,
  type VariableConsiderationInput,
} from "@erp/core/contracts/variable-consideration";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";
import { expectRelations } from "../support/variable-consideration-sample.ts";

type Next = (bound: bigint) => bigint;
const RUNS = 20_000;
const MAX = 99_999_999_999n;
const WHOLE = 10_000n;

const inRange = (next: Next, low: bigint, high: bigint) => low + next(high - low + 1n);
/** Ten-thousandths of a cent to the cent, half away from zero (non-negative here). */
const shown = (exact: bigint) => twoPlaces((exact * 2n + WHOLE) / (2n * WHOLE));
const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");
const compare = <T>(a: bigint, b: bigint, above: T, below: T, same: T) =>
  a > b ? above : a < b ? below : same;

/** An amount that often lands on an end of its range or near zero. */
function amount(next: Next) {
  const roll = next(10n);
  if (roll < 2n) return roll === 0n ? 0n : MAX;
  return roll < 5n ? inRange(next, 0n, 100_000_00n) : inRange(next, 0n, MAX);
}

/** Three probabilities in hundredths of a percent: at times tied or certain, at times not 100%. */
function probabilities(next: Next): [bigint, bigint, bigint] {
  const roll = next(10n);
  let set: [bigint, bigint, bigint];
  if (roll < 2n) {
    const tied = inRange(next, 1n, 5000n);
    const order = next(3n);
    const rest = WHOLE - 2n * tied;
    set =
      order === 0n ? [tied, tied, rest] : order === 1n ? [tied, rest, tied] : [rest, tied, tied];
  } else if (roll === 2n) {
    const certain = next(3n);
    set = [0n, 0n, 0n];
    set[Number(certain)] = WHOLE;
  } else {
    const first = inRange(next, 0n, WHOLE);
    const second = inRange(next, 0n, WHOLE - first);
    set = [first, second, WHOLE - first - second];
  }
  if (next(10n) === 0n) set[2] = set[2] === 0n ? 1n : set[2] - 1n;
  return set;
}

function randomInput(next: Next): VariableConsiderationInput {
  const [p1, p2, p3] = probabilities(next);
  const amounts = [amount(next), amount(next), amount(next)];
  if (next(5n) === 0n) amounts[1] = amounts[2] ?? 0n;
  const [a1 = 0n, a2 = 0n, a3 = 0n] = amounts;
  return {
    fixedConsideration: twoPlaces(amount(next)),
    ...{ amount1: twoPlaces(a1), amount2: twoPlaces(a2), amount3: twoPlaces(a3) },
    ...{ probability1: twoPlaces(p1), probability2: twoPlaces(p2), probability3: twoPlaces(p3) },
    method: next(2n) === 0n ? "expectedValue" : "mostLikely",
    constraintAmount: twoPlaces(amount(next)),
  };
}

const centsOf = (text: string) => BigInt(text.replace(".", ""));

/** The task book's formulas, written apart from the calculation. */
function expected(input: VariableConsiderationInput) {
  const rows = ([1, 2, 3] as const).map((n) => ({
    amount: centsOf(input[`amount${n}`]),
    probability: centsOf(input[`probability${n}`]),
  }));
  if (rows.reduce((sum, { probability }) => sum + probability, 0n) !== WHOLE)
    return { status: "invalid", issues: [{ path: [], code: "probability_sum" }] };
  const [top] = rows.map(({ probability }) => probability).sort((a, b) => Number(b - a));
  const tops = new Set(rows.filter((row) => row.probability === top).map((row) => row.amount));
  if (tops.size > 1) return { status: "invalid", issues: [{ path: [], code: "most_likely_tie" }] };
  const [w1 = 0n, w2 = 0n, w3 = 0n] = rows.map((row) => row.amount * row.probability);
  const e = w1 + w2 + w3;
  const m = ([...tops][0] ?? 0n) * WHOLE;
  const x = input.method === "expectedValue" ? e : m;
  const c = centsOf(input.constraintAmount) * WHOLE;
  const [included = 0n] = [x, c].sort((a, b) => Number(a - b));
  return {
    status: "calculated",
    method: input.method,
    weighted: { outcome1: shown(w1), outcome2: shown(w2), outcome3: shown(w3) },
    expectedValue: shown(e),
    mostLikely: shown(m),
    estimate: shown(x),
    included: shown(included),
    constrained: shown(x - included),
    transactionPrice: shown(centsOf(input.fixedConsideration) * WHOLE + included),
    gap: shown(e > m ? e - m : m - e),
    claims: {
      constraint: c < x ? "binding" : "notBinding",
      methodGap: compare(e, m, "expectedHigher", "mostLikelyHigher", "equal"),
    },
  };
}

describe("FA-44 properties (seed 90, 20,000 inputs)", () => {
  const next = seededGenerator(90);
  const inputs = Array.from({ length: RUNS }, () => randomInput(next));
  const results = inputs.map((input) => [input, calculate(input)] as const);

  it("every input passes the field rules", () => {
    for (const [input, result] of results)
      expect(result.status, JSON.stringify(input)).not.toBe("fieldIssues");
  });

  it("every result equals the oracle: the figures and claims, or the first rule", () => {
    for (const [input, result] of results)
      expect(result, JSON.stringify(input)).toEqual(expected(input));
  });

  it("included + constrained = X, T = F + included, included ≤ C, rows within 0.01 of E", () => {
    for (const [input, result] of results)
      if (result.status === "calculated") expectRelations(input);
  });

  it("every figure is at most 16 characters grouped", () => {
    for (const [, result] of results) {
      if (result.status !== "calculated") continue;
      const { weighted, status: _, method: __, claims: ___, ...figures } = result;
      for (const value of [...Object.values(weighted), ...Object.values(figures)])
        expect(grouped(value).length, value).toBeLessThanOrEqual(16);
    }
  });

  it("both methods × all six claim combinations and both rules occur", () => {
    const seen = new Set(
      results.map(([, result]) =>
        result.status === "calculated"
          ? `${result.method}/${result.claims.constraint}/${result.claims.methodGap}`
          : result.status === "invalid"
            ? result.issues[0]?.code
            : result.status,
      ),
    );
    const combinations = ["expectedValue", "mostLikely"].flatMap((method) =>
      ["binding", "notBinding"].flatMap((constraint) =>
        ["expectedHigher", "mostLikelyHigher", "equal"].map(
          (gap) => `${method}/${constraint}/${gap}`,
        ),
      ),
    );
    expect([...seen].sort()).toEqual(
      [...combinations, "probability_sum", "most_likely_tie"].sort(),
    );
  });
});

describe("FA-44 exact arithmetic", () => {
  it("whole cents only: no toFixed, parseFloat, Math or ** (JSDoc aside) in the calculation", () => {
    const source = ["calc", "claims", "claim-text", "fields", "schema"]
      .map((part) => `variable-consideration-${part}.ts`)
      .concat("variable-consideration.ts")
      .map((name) => readFileSync(new URL(`../../src/contracts/${name}`, import.meta.url), "utf8"))
      .join("\n");
    expect(source).not.toMatch(/toFixed|parseFloat|Math\.|(?<!\/)\*\*/u);
  });
});
