// FAMA-42 (D1120) AC 1–2: MA-17's hand-calculated figures and contrasts 2–7 and 9, every key and
// its order; the field rules and the wire shape; and, over 500 seeded random inputs (costs to
// 999,999,999.99, two or three of each kind of department), every method's production totals
// add up to the support costs.
import { describe, expect, it } from "vitest";
import {
  calculateSupportAllocation,
  type SupportAllocationInput,
} from "@erp/core/contracts/support-allocation";
import { supportAllocationInputSchema } from "@erp/core/contracts/support-allocation-schema";
import {
  ma17Contrasts,
  ma17FieldErrors,
  ma17Service as service,
  ma17SupportAllocation as ma17,
} from "@erp/core/textbook";

const issuesOf = (input: SupportAllocationInput) => {
  const result = calculateSupportAllocation(input);
  return result.status === "fieldIssues" ? result.issues : [];
};
const [maintenance, power] = ma17.inputs.services;
const withPower = (cost: string, toServices: string[], toProduction: string[]) => ({
  ...ma17.inputs,
  services: [maintenance ?? service("", [], []), service(cost, toServices, toProduction)],
});

describe("MA-17 support department cost allocation", () => {
  it("matches every hand-calculated figure, keys in order", () => {
    expect(JSON.stringify(calculateSupportAllocation(ma17.inputs))).toBe(
      JSON.stringify(ma17.expected),
    );
  });

  it.each(Object.entries(ma17Contrasts))("matches the %s contrast in every key", (_, contrast) => {
    expect(JSON.stringify(calculateSupportAllocation(contrast.inputs))).toBe(
      JSON.stringify(contrast.expected),
    );
  });
});

describe("MA-17 field rules", () => {
  it("case 8: no share to production, and a row that does not add up to 100 %", () => {
    expect(issuesOf(ma17FieldErrors.noProduction)).toEqual([
      { path: ["services", 0], code: "production_share_required" },
    ]);
    expect(issuesOf(ma17FieldErrors.notFull)).toEqual([
      { path: ["services", 1], code: "sum_not_100" },
    ]);
  });

  it("a share over 100.00 is too large and an empty one required; the row is then not summed", () => {
    expect(issuesOf(withPower("40000.00", ["0", ""], ["100", "0"]))).toEqual([]);
    expect(issuesOf(withPower("40000.00", ["0", ""], ["100.01", ""]))).toEqual([
      { path: ["services", 1, "toProduction", 0], code: "too_large" },
      { path: ["services", 1, "toProduction", 1], code: "required" },
    ]);
  });

  it("costs from 0.00 to 999,999,999.99, two places at most", () => {
    const codes = (cost: string) =>
      issuesOf(withPower(cost, ["10", ""], ["40", "50"])).map(({ code }) => code);
    expect(codes("0.00")).toEqual([]);
    expect(codes("999999999.99")).toEqual([]);
    expect(codes("-0.01")).toEqual(["too_small"]);
    expect(codes("1000000000.00")).toEqual(["too_large"]);
    expect(codes("1.001")).toEqual(["invalid_decimal"]);
    expect(codes(" ")).toEqual(["required"]);
  });

  it("the wire schema takes no name and no other key, checks the shape, and carries the codes", () => {
    const fails = (input: unknown) =>
      supportAllocationInputSchema.safeParse(input).success === false;
    expect(fails({ ...ma17.inputs, services: [{ ...maintenance, name: "机修" }, power] })).toBe(
      true,
    );
    expect(fails({ ...ma17.inputs, note: "x" })).toBe(true);
    expect(fails({ ...ma17.inputs, productionCount: 3 })).toBe(true);
    expect(fails(withPower("40000.00", ["10", "0"], ["40", "50"]))).toBe(true);
    expect(fails({ ...ma17.inputs, services: [maintenance] })).toBe(true);
    const parsed = supportAllocationInputSchema.safeParse(ma17FieldErrors.notFull);
    expect(parsed.error?.issues.map(({ message }) => message)).toEqual(["sum_not_100"]);
    expect(supportAllocationInputSchema.parse(ma17.inputs)).toEqual(ma17.inputs);
  });
});

/** A seeded linear congruential generator: the same cases on every run. */
function generator(seed: number) {
  let state = BigInt(seed);
  return (bound: bigint) => {
    state = (state * 6364136223846793005n + 1442695040888963407n) % 2n ** 64n;
    return (state >> 11n) % bound;
  };
}

const decimal = (hundredths: bigint) =>
  `${hundredths / 100n}.${String(hundredths % 100n).padStart(2, "0")}`;
const cents = (amount: string) => BigInt(amount.replace(".", ""));
const sum = (amounts: readonly string[]) => amounts.reduce((a, v) => a + cents(v), 0n);

/** `count` basis-point shares adding up to 10,000, the first at least 1. */
function shares(next: (bound: bigint) => bigint, count: number) {
  const cuts = Array.from({ length: count - 1 }, () => next(10_000n)).sort((a, b) => Number(a - b));
  const parts = [...cuts, 10_000n].map((cut, i) => cut - (i === 0 ? 0n : (cuts[i - 1] ?? 0n)));
  if (parts[0] === 0n) return [10_000n, ...parts.slice(1).map(() => 0n)];
  return parts;
}

/** n support and m production departments; each row gives at least one basis point to production. */
function randomInput(next: (bound: bigint) => bigint): SupportAllocationInput {
  const n = Number(next(2n)) + 2;
  const m = Number(next(2n)) + 2;
  const services = Array.from({ length: n }, (_, i) => {
    const [first = 10_000n, ...rest] = shares(next, n - 1 + m);
    const toProduction = [first, ...rest.slice(n - 1)];
    const others = rest.slice(0, n - 1).map(decimal);
    others.splice(i, 0, "");
    return service(decimal(next(99_999_999_999n + 1n)), others, toProduction.map(decimal));
  });
  return { services, productionCount: m };
}

describe("MA-17 identity", () => {
  it("over 500 random inputs: each method's production totals add up to the support costs", () => {
    const next = generator(42);
    for (let n = 0; n < 500; n += 1) {
      const input = randomInput(next);
      const result = calculateSupportAllocation(input);
      if (result.status === "fieldIssues") throw new Error(JSON.stringify(input));
      const costs = sum(input.services.map(({ cost }) => cost));
      expect(sum(result.direct)).toBe(costs);
      expect(sum(result.stepDown.totals)).toBe(costs);
      expect(sum(result.reciprocal.totals)).toBe(costs);
      expect(cents(result.costTotal)).toBe(costs);
    }
  });
});
