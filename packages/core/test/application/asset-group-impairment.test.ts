// FAMA-55 (D1192) AC 1–2: FA-28's hand-calculated sample and contrasts 2–14, 16 and 17 to the
// cent in every key and its order, the round counts of cases 1 and 10, where case 12's cent
// lands, the claims of each case per the task book's table, and the exact capping comparison.
// Field rules and the wire schema are in asset-group-impairment-fields.test.ts; properties over
// random input and the two-step test in asset-group-impairment-properties.test.ts.
import type { AssetGroupImpairmentInput } from "@erp/core/application";
import {
  fa28Asset as asset,
  fa28Contrasts as contrasts,
  fa28AssetGroupImpairment as fa28,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { cents, claimLine, figuresOf } from "../support/asset-group-impairment.ts";

/** The figures in the textbook's shape: the summary, each asset's loss, the rounds, the claims. */
function expectationOf(input: AssetGroupImpairmentInput) {
  const figures = figuresOf(input);
  return {
    recoverable: figures.recoverable,
    groupCarrying: figures.groupCarrying,
    loss: figures.loss,
    goodwillLoss: figures.goodwillLoss,
    assetLossTotal: figures.assetLossTotal,
    unallocated: figures.unallocated,
    losses: figures.rows.map((row) => row.loss),
    rounds: figures.rounds,
    claims: figures.claims,
  };
}
const rowsOf = (input: AssetGroupImpairmentInput) =>
  figuresOf(input).rows.map(({ loss, after, limit }) => `${loss} ${after} ${limit}`);
/** L − N, the impairment actually recognised. */
const recognisedOf = (input: AssetGroupImpairmentInput) => {
  const { loss, unallocated } = figuresOf(input);
  return cents(loss) - cents(unallocated);
};
/** No goodwill, no group fair value: the shortfall goes straight to the assets. */
const bare = (valueInUse: string, assets: AssetGroupImpairmentInput["assets"]) => ({
  goodwill: "0",
  groupNetFairValue: null,
  valueInUse,
  assets,
});

describe("FA-28 asset group impairment", () => {
  it("case 1: matches every hand-calculated figure, keys in order, in two rounds", () => {
    expect(JSON.stringify(expectationOf(fa28.inputs))).toBe(JSON.stringify(fa28.expected));
    expect(figuresOf(fa28.inputs).rounds).toBe(2);
    expect(figuresOf(fa28.inputs).rows).toEqual([
      { carrying: "1000000.00", floor: null, loss: "257142.86", after: "742857.14", limit: "none" },
      {
        carrying: "1500000.00",
        floor: "1400000.00",
        loss: "100000.00",
        after: "1400000.00",
        limit: "capped",
      },
      {
        carrying: "2500000.00",
        floor: null,
        loss: "642857.14",
        after: "1857142.86",
        limit: "none",
      },
    ]);
  });

  it.each(Object.entries(contrasts))("matches the %s contrast in every key", (_, contrast) => {
    expect(JSON.stringify(expectationOf(contrast.inputs))).toBe(JSON.stringify(contrast.expected));
  });

  it("case 10 takes three rounds: A capped first, B second, C takes the rest", () => {
    const { inputs } = contrasts.threeRounds;
    expect(figuresOf(inputs).rounds).toBe(3);
    expect(rowsOf(inputs)).toEqual([
      "100000.00 900000.00 capped",
      "300000.00 700000.00 capped",
      "500000.00 500000.00 none",
    ]);
  });

  it("case 12's one cent lands on asset 2 by cumulative rounding", () => {
    expect(figuresOf(contrasts.roundingCent.inputs).rows.map((row) => row.loss)).toEqual([
      "0.00",
      "0.01",
      "0.00",
    ]);
  });

  it("case 13 writes the widest group down to 0.00 everywhere", () => {
    const figures = figuresOf(contrasts.widest.inputs);
    expect(figures.groupCarrying).toBe("5999999999.94");
    expect(figures.rows.map((row) => row.after)).toEqual(Array(5).fill("0.00"));
  });

  it("recognises L − N: case 6 1,000,000.00, case 16 30.00, case 17 0.00", () => {
    expect(recognisedOf(contrasts.allCapped.inputs)).toBe(100_000_000n);
    expect(recognisedOf(contrasts.review.inputs)).toBe(3_000n);
    expect(recognisedOf(contrasts.noRoom.inputs)).toBe(0n);
  });

  it("case 16 takes the asset down to its floor; case 17's asset has no room and keeps 100.00", () => {
    expect(rowsOf(contrasts.review.inputs)).toEqual(["20.00 80.00 capped"]);
    expect(rowsOf(contrasts.noRoom.inputs)).toEqual(["0.00 100.00 noRoom"]);
  });
});

describe("FA-28 claims per the task book's table (S63 rules 23, 27 and 31)", () => {
  it.each([
    ["1", fa28.inputs, "valueInUse some full some(1) none"],
    ["2", contrasts.noImpairment.inputs, "valueInUse none untouched none(0) none"],
    ["3", contrasts.partialGoodwill.inputs, "valueInUse some partial none(0) none"],
    ["4", contrasts.exactGoodwill.inputs, "valueInUse some full none(0) none"],
    ["5", contrasts.noFloor.inputs, "valueInUse some full none(0) none"],
    ["6", contrasts.allCapped.inputs, "valueInUse some full some(3) some"],
    ["7", contrasts.noGoodwill.inputs, "valueInUse some absent some(1) none"],
    ["8", contrasts.noGoodwillAllCapped.inputs, "valueInUse some absent some(3) some"],
    ["9a", contrasts.fairValue.inputs, "fairValue some full some(1) none"],
    ["9b", contrasts.equal.inputs, "equal some full some(1) none"],
    ["9c", contrasts.valueInUseOnly.inputs, "valueInUseOnly some full some(1) none"],
    ["10", contrasts.threeRounds.inputs, "valueInUseOnly some absent some(2) none"],
    ["11", contrasts.oneAssetCapped.inputs, "valueInUseOnly some absent some(1) some"],
    ["12", contrasts.roundingCent.inputs, "valueInUseOnly some absent none(0) none"],
    ["13", contrasts.widest.inputs, "valueInUseOnly some full none(0) none"],
    ["14", contrasts.atRecoverable.inputs, "valueInUseOnly none absent none(0) none"],
    ["16", contrasts.review.inputs, "valueInUseOnly some full some(1) some"],
    ["17", contrasts.noRoom.inputs, "valueInUseOnly some absent some(1) some"],
  ] as const)("case %s", (_, input, line) => {
    expect(claimLine(figuresOf(input))).toBe(line);
  });

  it("a share exactly at its cap is not capped; a fraction of a cent over it is", () => {
    const pair = [asset("1.00", "0.67"), asset("2.00")];
    const atCap = figuresOf(bare("2.01", pair));
    expect(atCap.rows.map((row) => `${row.loss} ${row.limit}`)).toEqual(["0.33 none", "0.66 none"]);
    expect(atCap.claims.floor).toBe("none");
    const over = figuresOf(bare("2.00", pair));
    expect(over.rows.map((row) => `${row.loss} ${row.limit}`)).toEqual([
      "0.33 capped",
      "0.67 none",
    ]);
    expect(`${over.claims.floor} ${over.claims.cappedCount}`).toBe("some 1");
  });
});
