// FAMA-82 (D1321) AC 1 and 3: over 5,000 seeded random inputs (seed 82) the page's result equals an
// independent oracle written from the task book's formulas in whole cents (N = P − T − C,
// F = P − C; the principal market if chosen, else the higher net; FV = F_M) — the figures, the
// market, the claim, or the first whole-set rule broken (`net_not_positive` before
// `markets_tied`). On every calculated result: N ≤ F in both markets, 0 < FV ≤ P_M ≤
// 999,999,999.99, and without a principal market N_M > N_O. All four claim values and both rules
// occur. Nothing in the calculation rounds: no toFixed, parseFloat or Math.
import {
  calculateFairValueMeasurement as calculate,
  type FairValueMeasurementInput,
} from "@erp/core/contracts/fair-value-measurement";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { seededGenerator, twoPlaces } from "../support/seeded-generator.ts";

type Next = (bound: bigint) => bigint;
type Market = "A" | "B";
const RUNS = 5_000;
const MAX = 99_999_999_999n;

const inRange = (next: Next, low: bigint, high: bigint) => low + next(high - low + 1n);
const cents = (text: string) => BigInt(text.replace(".", ""));
const other = (market: Market): Market => (market === "A" ? "B" : "A");

/** An amount from `low` that often lands on an end or on a few whole yuan, so nets tie. */
function amount(next: Next, low: bigint) {
  const roll = next(10n);
  if (roll < 2n) return roll === 0n ? low : MAX;
  if (roll < 7n) return inRange(next, low > 0n ? 1n : 0n, 30n) * 100n;
  const top = 10n ** inRange(next, 2n, 11n);
  return inRange(next, low, top < MAX ? top : MAX);
}

/** Market B's transaction costs that make its net equal market A's, when they are legal. */
function tyingCost(netA: bigint, priceB: bigint, transportB: bigint) {
  const cost = priceB - transportB - netA;
  return cost >= 0n && cost <= MAX ? cost : undefined;
}

function randomInput(next: Next): FairValueMeasurementInput {
  const principals = ["none", "A", "B"] as const;
  const [priceA, transactionA, transportA] = [amount(next, 1n), amount(next, 0n), amount(next, 0n)];
  const [priceB, transportB] = [amount(next, 1n), amount(next, 0n)];
  const netA = priceA - transactionA - transportA;
  const tie = next(6n) === 0n ? tyingCost(netA, priceB, transportB) : undefined;
  return {
    principalMarket: principals[Number(next(3n))] ?? "none",
    priceA: twoPlaces(priceA),
    transactionCostA: twoPlaces(transactionA),
    transportCostA: twoPlaces(transportA),
    priceB: twoPlaces(priceB),
    transactionCostB: twoPlaces(tie ?? amount(next, 0n)),
    transportCostB: twoPlaces(transportB),
  };
}

/** One market's net and price less transport, from the task book's table. */
function marketOf(input: FairValueMeasurementInput, market: Market) {
  const price = cents(input[`price${market}`]);
  const transport = cents(input[`transportCost${market}`]);
  return {
    net: price - cents(input[`transactionCost${market}`]) - transport,
    f: price - transport,
  };
}

/** What the task book says the page shows for one input, from the oracle alone. */
function expected(input: FairValueMeasurementInput) {
  const markets = { A: marketOf(input, "A"), B: marketOf(input, "B") };
  const rule = (code: string) => ({ status: "invalid", issues: [{ path: [], code }] });
  if (markets.A.net <= 0n || markets.B.net <= 0n) return rule("net_not_positive");
  const pm = input.principalMarket;
  if (pm === "none" && markets.A.net === markets.B.net) return rule("markets_tied");
  const used: Market = pm === "A" || pm === "B" ? pm : markets.A.net > markets.B.net ? "A" : "B";
  const [m, o] = [markets[used], markets[other(used)]];
  const basis =
    pm === "none"
      ? m.f >= o.f
        ? "mostAdvantageous"
        : "mostAdvantageousNotHighest"
      : m.net >= o.net
        ? "principal"
        : "principalOverAdvantageous";
  return {
    status: "calculated",
    netA: twoPlaces(markets.A.net),
    netB: twoPlaces(markets.B.net),
    priceLessTransportA: twoPlaces(markets.A.f),
    priceLessTransportB: twoPlaces(markets.B.f),
    fairValue: twoPlaces(m.f),
    market: used,
    claims: { basis },
  };
}

describe("FA-40 properties (seed 82, 5,000 inputs)", () => {
  const next = seededGenerator(82);
  const inputs = Array.from({ length: RUNS }, () => randomInput(next));
  const results = inputs.map((input) => [input, calculate(input)] as const);

  it("every input passes the field rules", () => {
    for (const [input, result] of results)
      expect(result.status, JSON.stringify(input)).not.toBe("fieldIssues");
  });

  it("every result equals the oracle: the figures, market and claim, or the first rule", () => {
    for (const [input, result] of results)
      expect(result, JSON.stringify(input)).toEqual(expected(input));
  });

  it("N ≤ F per market, 0 < FV ≤ P_M ≤ 999,999,999.99, no principal → N_M > N_O", () => {
    for (const [input, result] of results) {
      if (result.status !== "calculated") continue;
      const label = JSON.stringify(input);
      const { market } = result;
      for (const each of ["A", "B"] as const)
        expect(
          cents(result[`net${each}`]) <= cents(result[`priceLessTransport${each}`]),
          label,
        ).toBe(true);
      const fairValue = cents(result.fairValue);
      const price = cents(input[`price${market}`]);
      expect(fairValue > 0n && fairValue <= price && price <= MAX, label).toBe(true);
      if (input.principalMarket !== "none") continue;
      const [net, otherNet] = [result[`net${market}`], result[`net${other(market)}`]];
      expect(cents(net) > cents(otherNet), label).toBe(true);
    }
  });

  it("all four claim values and both whole-set rules occur", () => {
    const seen = new Set(
      results.map(([, result]) =>
        result.status === "calculated"
          ? result.claims.basis
          : result.status === "invalid"
            ? result.issues[0]?.code
            : result.status,
      ),
    );
    expect([...seen].sort()).toEqual(
      [
        "principal",
        "principalOverAdvantageous",
        "mostAdvantageous",
        "mostAdvantageousNotHighest",
        "net_not_positive",
        "markets_tied",
      ].sort(),
    );
  });
});

describe("FA-40 exact arithmetic", () => {
  it("whole cents only: no toFixed, parseFloat or Math in the calculation", () => {
    const source = [
      "fair-value-measurement-calc.ts",
      "fair-value-measurement-claims.ts",
      "fair-value-measurement-fields.ts",
    ]
      .map((name) => readFileSync(new URL(`../../src/contracts/${name}`, import.meta.url), "utf8"))
      .join("\n");
    expect(source).not.toMatch(/toFixed|parseFloat|Math\./);
  });
});
