// FAMA-49 (D1142) AC 1–3 and 5: MA-20's hand-calculated figures and contrasts 2–11 in every key
// and its order; cases 12 and 12′'s field errors and the other codes; the strict wire schema; and
// the facts and the claim gate, case by case. Properties over random input are in
// economic-order-quantity-properties.test.ts.
import {
  calculateEconomicOrderQuantity,
  type EconomicOrderQuantityInput,
  economicOrderQuantityClaims,
  economicOrderQuantityInputSchema,
} from "@erp/core/application";
import {
  ma20Contrasts as contrasts,
  ma20EconomicOrderQuantity as ma20,
  ma20FieldErrors,
  ma20LeadTooLong,
  withMa20,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";

const issuesOf = (input: EconomicOrderQuantityInput) => {
  const { result } = calculateEconomicOrderQuantity(input);
  return result.status === "fieldIssues" ? result.issues : [];
};
const codeOf = (changes: Partial<EconomicOrderQuantityInput>) =>
  issuesOf(withMa20(changes)).map(({ path, code }) => `${path[0]} ${code}`);
const factsOf = ({ inputs }: { inputs: EconomicOrderQuantityInput }) => {
  const { facts } = calculateEconomicOrderQuantity(inputs);
  if (!facts) throw new Error(`no figures for ${JSON.stringify(inputs)}`);
  return facts;
};
const claimsOf = (example: { inputs: EconomicOrderQuantityInput }) =>
  economicOrderQuantityClaims(factsOf(example));

describe("MA-20 economic order quantity", () => {
  it("matches every hand-calculated figure, keys in order", () => {
    const { result } = calculateEconomicOrderQuantity(ma20.inputs);
    expect(JSON.stringify(result)).toBe(JSON.stringify(ma20.expected));
  });

  it.each(Object.entries(contrasts))("matches the %s contrast in every key", (_, contrast) => {
    const { result } = calculateEconomicOrderQuantity(contrast.inputs);
    expect(JSON.stringify(result)).toBe(JSON.stringify(contrast.expected));
  });

  it("case 2 takes the cheaper neighbour, not Q* rounded", () => {
    expect(contrasts.neighbours.expected.star).toBe("10.49");
    expect(contrasts.neighbours.expected.quantity).toBe("11");
  });
});

describe("MA-20 field rules", () => {
  it("case 12: D, K and Qu out of range, H required; no figures are shown", () => {
    expect(calculateEconomicOrderQuantity(ma20FieldErrors)).toEqual({
      result: {
        status: "fieldIssues",
        issues: [
          { path: ["demand"], code: "out_of_range" },
          { path: ["orderCost"], code: "out_of_range" },
          { path: ["holdingCost"], code: "required" },
          { path: ["customQuantity"], code: "out_of_range" },
        ],
      },
    });
  });

  it("case 12′: a lead time longer than the working days", () => {
    expect(issuesOf(ma20LeadTooLong)).toEqual([{ path: ["leadDays"], code: "out_of_range" }]);
    expect(codeOf({ workingDays: "5", leadDays: "5" })).toEqual([]);
    expect(codeOf({ workingDays: "0", leadDays: "366" })).toEqual(["workingDays out_of_range"]);
  });

  it("counts: whole, from their minimum, up to 999,999,999", () => {
    expect(codeOf({ demand: "999999999", safetyStock: "0" })).toEqual([]);
    expect(codeOf({ demand: "1000000000" })).toEqual(["demand too_large"]);
    expect(codeOf({ demand: "12.5" })).toEqual(["demand invalid"]);
    expect(codeOf({ demand: "1,000" })).toEqual(["demand invalid"]);
    expect(codeOf({ safetyStock: "-1" })).toEqual(["safetyStock out_of_range"]);
    expect(codeOf({ workingDays: "367" })).toEqual(["workingDays out_of_range"]);
    expect(codeOf({ leadDays: " " })).toEqual(["leadDays required"]);
  });

  it("costs: 0.01 to 999,999,999.99 with two places", () => {
    expect(codeOf({ orderCost: "0.01", holdingCost: "999999999.99" })).toEqual([]);
    expect(codeOf({ orderCost: "1.234" })).toEqual(["orderCost invalid"]);
    expect(codeOf({ holdingCost: "1000000000" })).toEqual(["holdingCost too_large"]);
    expect(codeOf({ holdingCost: "-4" })).toEqual(["holdingCost out_of_range"]);
  });

  it("a blank custom quantity means none", () => {
    expect(codeOf({ customQuantity: "" })).toEqual([]);
    expect(factsOf({ inputs: withMa20({ customQuantity: " " }) }).customComparison).toBe("none");
    expect(
      calculateEconomicOrderQuantity(withMa20({ customQuantity: "" })).result,
    ).not.toHaveProperty("custom");
  });

  it("the wire schema takes exactly the inputs and carries the codes", () => {
    const fails = (input: unknown) =>
      economicOrderQuantityInputSchema.safeParse(input).success === false;
    expect(fails({ ...ma20.inputs, result: ma20.expected })).toBe(true);
    expect(fails({ ...ma20.inputs, status: "ok" })).toBe(true);
    expect(fails({ ...ma20.inputs, demand: "1".repeat(21) })).toBe(true);
    const { holdingCost: _, ...missing } = ma20.inputs;
    expect(fails(missing)).toBe(true);
    const { customQuantity: __, ...withoutCustom } = ma20.inputs;
    expect(economicOrderQuantityInputSchema.parse(withoutCustom)).toEqual(withoutCustom);
    const parsed = economicOrderQuantityInputSchema.safeParse(ma20FieldErrors);
    expect(parsed.error?.issues.map(({ path, message }) => [path, message])).toEqual([
      [["demand"], "out_of_range"],
      [["orderCost"], "out_of_range"],
      [["holdingCost"], "required"],
      [["customQuantity"], "out_of_range"],
    ]);
  });
});

describe("MA-20 facts and claim gate (S61 rules 23 and 27)", () => {
  it("the sample: balanced costs, safety stock, a whole lead demand, a custom order costing more", () => {
    expect(factsOf(ma20)).toEqual({
      belowOne: false,
      starFractional: false,
      candidateTie: false,
      costsBalanced: true,
      hasSafetyStock: true,
      leadDemandRoundedUp: false,
      customComparison: "more",
    });
    expect(claimsOf(ma20)).toEqual({
      costsBalanced: true,
      comparesNeighbours: false,
      tieTakesSmaller: false,
      ordersOne: false,
      safetyStockAddsCost: true,
      leadDemandRoundedUp: false,
      customCostsMore: true,
      customSameToTheCent: false,
    });
  });

  // Each claim, then the cases where it must not be made (the task book's counterexamples).
  it.each([
    ["costsBalanced", ["neighbours", "roundedUp", "tie", "splitCents"]],
    ["comparesNeighbours", ["belowOne"]],
    ["tieTakesSmaller", ["neighbours"]],
    ["ordersOne", ["noLeadNoSafety"]],
    ["safetyStockAddsCost", ["noLeadNoSafety", "tie"]],
    ["customCostsMore", ["customAtQ", "splitCents", "tieOther"]],
    ["customSameToTheCent", ["customAtQ"]],
  ] as const)("%s is withheld in %j", (claim, names) => {
    for (const name of names) expect(claimsOf(contrasts[name])[claim]).toBe(false);
  });

  it("each claim is made where its fact holds", () => {
    expect(claimsOf(contrasts.neighbours).comparesNeighbours).toBe(true);
    expect(claimsOf(contrasts.tie).tieTakesSmaller).toBe(true);
    expect(claimsOf(contrasts.belowOne).ordersOne).toBe(true);
    expect(claimsOf(contrasts.roundedUp).leadDemandRoundedUp).toBe(true);
    expect(claimsOf(contrasts.splitCents).customSameToTheCent).toBe(true);
    expect(claimsOf(contrasts.splitCentsAbove).customSameToTheCent).toBe(true);
    expect(claimsOf(contrasts.tieOther).customSameToTheCent).toBe(true);
    expect(claimsOf(contrasts.orderMore).customCostsMore).toBe(true);
    expect(factsOf(contrasts.customAtQ).customComparison).toBe("equal");
  });

  it("case 9 shows ordering and holding equal but they are not, so no balance is claimed", () => {
    const { orderingCost, holdingCost } = contrasts.splitCents.expected;
    expect(orderingCost).toBe(holdingCost);
    expect(factsOf(contrasts.splitCents).costsBalanced).toBe(false);
  });
});
