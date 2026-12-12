// FA11-SIGN (D1172): which way each deferred tax total moved, decided in one place, and the
// Copilot claims built from it, for each of the task book's thirteen reachable direction groups.
import { describe, expect, it } from "vitest";
import {
  calculateDeferredTax,
  type DeferredTaxFigures,
  type DeferredTaxInputs,
} from "@erp/core/contracts/deferred-tax";
import {
  type DeferredTaxDirection,
  deferredTaxMovements,
  deferredTaxSideMovement,
} from "../../src/application/deferred-tax-movements.ts";
import { deferredTaxClaimsInstruction } from "../../src/application/ai-interpret-scopes/deferred-tax.ts";
import {
  fa11SignForbidden,
  fa11SignGroup,
  fa11SignGroupOf,
  fa11SignGroups,
  withTotals,
} from "../support/fa11-sign-inputs.ts";

/** Each group's liability and asset directions, in the task book's row order. */
const directions: readonly (readonly [DeferredTaxDirection, DeferredTaxDirection])[] = [
  ["rose", "rose"],
  ["rose", "fell"],
  ["rose", "unchanged"],
  ["unchanged", "fell"],
  ["fell", "fell"],
  ["rose", "rose"],
  ["fell", "rose"],
  ["unchanged", "rose"],
  ["fell", "unchanged"],
  ["fell", "fell"],
  ["unchanged", "unchanged"],
  ["rose", "rose"],
  ["fell", "fell"],
];

const figuresOf = (inputs: DeferredTaxInputs): DeferredTaxFigures => {
  const result = calculateDeferredTax(inputs);
  if (result.status !== "ok") throw new Error(JSON.stringify(result));
  return result;
};
const unsigned = (movement: string) => movement.replace(/^-/u, "");

describe("deferredTaxSideMovement", () => {
  it("reads the direction from the sign and drops only the sign", () => {
    expect(deferredTaxSideMovement("-2500.00")).toEqual({ direction: "fell", amount: "2500.00" });
    expect(deferredTaxSideMovement("0.02")).toEqual({ direction: "rose", amount: "0.02" });
    expect(deferredTaxSideMovement("0.00")).toEqual({ direction: "unchanged", amount: "0.00" });
  });
});

describe("deferredTaxMovements (FA11-SIGN)", () => {
  it.each(fa11SignGroups.map((group, at) => [group.name, group, directions[at]] as const))(
    "%s: the calculation's movements and their directions",
    (_name, group, expected) => {
      const figures = figuresOf(group.inputs);
      expect(figures).toMatchObject({
        deferredEffect: group.effect,
        deferredTaxLiability: { movement: group.liability },
        deferredTaxAsset: { movement: group.asset },
      });
      const { liability, asset } = deferredTaxMovements(figures);
      expect([liability.direction, asset.direction]).toEqual(expected);
      expect([liability.amount, asset.amount]).toEqual(
        [group.liability, group.asset].map(unsigned),
      );
    },
  );

  it("reaches only the thirteen groups: 6 under zero and 4 under expense and benefit cannot occur", () => {
    const totals = [0, 1000, 2500];
    const reached = new Set<string | undefined>();
    for (const [dtlOpen, dtlClose, dtaOpen, dtaClose] of totals.flatMap((a) =>
      totals.flatMap((b) => totals.flatMap((c) => totals.map((d) => [a, b, c, d]))),
    ))
      reached.add(fa11SignGroupOf(withTotals([dtlOpen, dtlClose], [dtaOpen, dtaClose])));
    const groups = fa11SignGroups.map((group) => fa11SignGroupOf(group.inputs));
    expect(new Set(groups).size).toBe(13);
    expect([...reached].sort()).toEqual([...groups].sort());
  });
});

describe("FA-11 claims instruction, each total's direction (FA11-SIGN)", () => {
  const ZERO =
    "Claims allowed for this result: The net deferred tax is zero: say the `incomeTaxExpense` equals the `currentTax`, and do not explain a difference between them.";
  const instructionOf = (inputs: DeferredTaxInputs) =>
    deferredTaxClaimsInstruction(figuresOf(inputs));
  const totalSaid = (key: string, movement: string) => {
    const { direction, amount } = deferredTaxSideMovement(movement);
    return direction === "unchanged"
      ? `\`${key}\` total was unchanged`
      : `\`${key}\` total ${direction} by ${amount}`;
  };

  it.each(
    fa11SignGroups.filter((group) => group.effect !== "zero").map((g) => [g.name, g] as const),
  )("%s: the relation and both directions, never a signed comparison", (_name, group) => {
    const text = instructionOf(group.inputs);
    const relation = group.effect === "expense" ? "above" : "below";
    expect(text).toContain(`The \`incomeTaxExpense\` is ${relation} the \`currentTax\`.`);
    expect(text).toContain(totalSaid("deferredTaxLiability", group.liability));
    expect(text).toContain(totalSaid("deferredTaxAsset", group.asset));
    expect(text).toContain("do not compare the signed movements");
    expect(text).toContain("do not say that no item moved.");
    for (const said of [...fa11SignForbidden.comparison, ...fa11SignForbidden.signed])
      expect(text).not.toContain(said);
  });

  it("adds both totals' common direction to the zero claim only when they moved", () => {
    expect(instructionOf(fa11SignGroup(11).inputs)).toBe(ZERO);
    expect(instructionOf(fa11SignGroup(12).inputs)).toBe(`${ZERO} Both totals rose by 5000.00.`);
    expect(instructionOf(fa11SignGroup(13).inputs)).toBe(`${ZERO} Both totals fell by 5000.00.`);
  });
});
