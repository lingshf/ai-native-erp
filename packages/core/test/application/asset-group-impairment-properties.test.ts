// FAMA-55 (D1192) AC 1–2: over 20,000 seeded random inputs (seed 55, as the PO's recomputation)
// each loss stays within 0 and its cap, L_G + Σloss + N = L, a fully allocated shortfall leaves
// the group at RA, exactly the nine reachable structures occur and none of the unreachable ones;
// and the one-step result equals an independent two-step test (the task book's "口径") to the cent,
// with cases 6 and 16's intermediate figures asserted.
import type { AssetGroupImpairmentFigures, AssetGroupImpairmentInput } from "@erp/core/application";
import { fa28Contrasts as contrasts } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { cents, figuresOf, sum } from "../support/asset-group-impairment.ts";
import { type TwoStepInput, twoStepImpairment } from "../support/asset-group-two-step.ts";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
const ASSET_CAP = 99_999_999_999n;
const GROUP_CAP = 999_999_999_999n;
const min = (a: bigint, b: bigint) => (a < b ? a : b);
const max = (a: bigint, b: bigint) => (a > b ? a : b);

/** A net fair value: empty, at or above the carrying amount (no room), or below it. */
function randomFloor(next: Next, carrying: bigint, scale: bigint): string | null {
  const pick = next(4n);
  if (pick === 0n) return null;
  if (pick === 1n) return twoPlaces(min(ASSET_CAP, carrying + next(scale)));
  return twoPlaces(next(carrying + 1n));
}

/** A valid input; small scales reach the rounding cents, PV straddles the group's carrying. */
function randomInput(next: Next): AssetGroupImpairmentInput {
  const scale = 10n ** (1n + next(11n));
  const carryings = Array.from({ length: Number(1n + next(5n)) }, () =>
    min(ASSET_CAP, 1n + next(scale)),
  );
  const goodwill = next(3n) === 0n ? 0n : min(ASSET_CAP, next(scale * 2n));
  const groupCarrying = goodwill + sum(carryings);
  const amount = () => twoPlaces(min(GROUP_CAP, next(groupCarrying * 2n + 2n)));
  return {
    goodwill: twoPlaces(goodwill),
    groupNetFairValue: next(3n) === 0n ? null : amount(),
    valueInUse: amount(),
    assets: carryings.map((carrying) => ({
      carrying: twoPlaces(carrying),
      netFairValue: randomFloor(next, carrying, scale),
    })),
  };
}

function unitsOf(input: AssetGroupImpairmentInput): TwoStepInput {
  const optional = (value: string | null) => (value === null ? null : cents(value));
  const fair = optional(input.groupNetFairValue);
  const inUse = cents(input.valueInUse);
  return {
    goodwill: cents(input.goodwill),
    recoverable: fair === null ? inUse : max(fair, inUse),
    assets: input.assets.map(({ carrying, netFairValue }) => ({
      carrying: cents(carrying),
      netFairValue: optional(netFairValue),
    })),
  };
}

/** Loss bounds, the identity L_G + Σloss + N = L and, with N = 0 and L > 0, the total at RA. */
function checkAmounts(units: TwoStepInput, figures: AssetGroupImpairmentFigures) {
  const losses = figures.rows.map((row) => cents(row.loss));
  units.assets.forEach(({ carrying, netFairValue }, at) => {
    const cap = max(0n, carrying - max(netFairValue ?? 0n, 0n));
    const loss = losses[at] ?? -1n;
    expect(loss >= 0n && loss <= cap).toBe(true);
  });
  const [loss, goodwillLoss, unallocated] = [
    figures.loss,
    figures.goodwillLoss,
    figures.unallocated,
  ].map(cents);
  expect(goodwillLoss + sum(losses) + unallocated).toBe(loss);
  if (unallocated === 0n && loss > 0n) {
    const after = units.goodwill - goodwillLoss + sum(figures.rows.map((row) => cents(row.after)));
    expect(after).toBe(units.recoverable);
  }
}

/** The task book's unreachable combinations, by name; none may hold. */
function unreachable({ claims, assetCount }: AssetGroupImpairmentFigures, goodwill: bigint) {
  return [
    claims.unallocated === "some" && claims.floor === "none" && "unallocated without floor",
    claims.unallocated === "some" && claims.cappedCount !== assetCount && "unallocated, some open",
    claims.goodwill === "partial" && claims.floor === "some" && "partial goodwill with floor",
    claims.impairment === "none" &&
      claims.goodwill !== "absent" &&
      claims.goodwill !== "untouched" &&
      "no impairment, goodwill written down",
    claims.impairment === "none" && claims.floor === "some" && "no impairment, floor",
    claims.goodwill === "untouched" && goodwill === 0n && "untouched without goodwill",
    (claims.floor === "some") !== claims.cappedCount > 0 && "floor and count disagree",
  ].filter(Boolean);
}

/** The one-step result equals the independent two-step test to the cent. */
function checkTwoStep(units: TwoStepInput, figures: AssetGroupImpairmentFigures) {
  const twoStep = twoStepImpairment(units);
  expect([twoStep.goodwillLoss, ...twoStep.losses, twoStep.unallocated]).toEqual([
    cents(figures.goodwillLoss),
    ...figures.rows.map((row) => cents(row.loss)),
    cents(figures.unallocated),
  ]);
}

const structureOf = ({ claims }: AssetGroupImpairmentFigures) =>
  `${claims.impairment} ${claims.goodwill} ${claims.floor} ${claims.unallocated}`;

describe("FA-28 allocation over random input", () => {
  it("holds over 20,000 inputs: bounds, identities, nine structures, two steps", () => {
    const next = seededGenerator(55);
    const structures = new Set<string>();
    let goodwillWithUnallocated = 0;
    let noRoom = 0;
    for (let run = 0; run < 20_000; run += 1) {
      const input = randomInput(next);
      const units = unitsOf(input);
      const figures = figuresOf(input);
      checkAmounts(units, figures);
      expect(unreachable(figures, units.goodwill)).toEqual([]);
      checkTwoStep(units, figures);
      structures.add(structureOf(figures));
      if (units.goodwill > 0n && cents(figures.unallocated) > 0n) goodwillWithUnallocated += 1;
      if (figures.rows.some((row) => row.limit === "noRoom")) noRoom += 1;
    }
    expect([...structures].sort()).toEqual([
      "none absent none none",
      "none untouched none none",
      "some absent none none",
      "some absent some none",
      "some absent some some",
      "some full none none",
      "some full some none",
      "some full some some",
      "some partial none none",
    ]);
    expect(goodwillWithUnallocated).toBeGreaterThan(100);
    expect(noRoom).toBeGreaterThan(100);
  });
});

describe("FA-28 two steps (ASBE 8 article 25) against one", () => {
  it("case 6: step 1 caps all three and leaves 600,000.00; step 2's difference is 1,200,000.00", () => {
    const { step1, step2, unallocated } = twoStepImpairment(unitsOf(contrasts.allCapped.inputs));
    expect(step1).toEqual({
      difference: 100_000_000n,
      losses: [10_000_000n, 10_000_000n, 20_000_000n],
      unallocated: 60_000_000n,
    });
    expect([step2.difference, step2.goodwillLoss, unallocated]).toEqual([
      120_000_000n,
      60_000_000n,
      60_000_000n,
    ]);
    checkTwoStep(unitsOf(contrasts.allCapped.inputs), figuresOf(contrasts.allCapped.inputs));
  });

  it("case 16: step 1 is 20.00 with 30.00 unallocatable; step 2's difference is 40.00", () => {
    const units = unitsOf(contrasts.review.inputs);
    const { step1, step2, goodwillLoss, losses, unallocated } = twoStepImpairment(units);
    expect(step1).toEqual({ difference: 5_000n, losses: [2_000n], unallocated: 3_000n });
    expect([step2.difference, step2.losses, step2.unallocated]).toEqual([4_000n, [0n], 3_000n]);
    expect([goodwillLoss, losses, unallocated]).toEqual([1_000n, [2_000n], 3_000n]);
    checkTwoStep(units, figuresOf(contrasts.review.inputs));
  });
});
