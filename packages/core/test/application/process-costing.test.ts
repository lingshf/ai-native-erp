// FAMA-17 (D937, D940 ①) MA-8 hand-calculated constants. Every assertion names its layer: the
// exact layer is a pair of BigInts, the shown layer the result's two-place strings.
import { describe, expect, it } from "vitest";
import {
  calculateProcessCosting,
  processCostingClaims,
  processCostingExact,
  type ProcessCostingExact,
  type ProcessCostingInputs,
  type Ratio,
} from "@erp/core/contracts/process-costing";
import {
  ma8NoUnitsCompleted as none,
  ma8OpeningNotCompleted as notCompleted,
  ma8ProcessCosting as ma8,
  ma8RoundingFixture as rounding,
} from "@erp/core/textbook";
import {
  processCostingElementsCancel,
  processCostingExactTie,
  processCostingNoOpening,
  processCostingRoundedTie,
} from "../support/audit-08-inputs.ts";

const plus = (...values: Ratio[]): Ratio =>
  values.reduce((a, b) => ({ n: a.n * b.d + b.n * a.d, d: a.d * b.d }), { n: 0n, d: 1n });
/** Equal as numbers, whatever the fractions' terms. */
const same = (a: Ratio, b: Ratio) => a.n * b.d === b.n * a.d;
const whole = (cents: bigint): Ratio => ({ n: cents, d: 100n });

type Method = Exclude<ProcessCostingExact["fifo"], { status: "notApplicable" }>;
function method(exact: ProcessCostingExact, which: "weightedAverage" | "fifo"): Method {
  const found = exact[which];
  if ("status" in found) throw new Error(`${which} does not apply`);
  return found;
}
const accountedFor = ({ completed, endingWip }: Method) =>
  plus(completed, endingWip.materials, endingWip.conversion);

describe("MA-8 process costing, hand-calculated", () => {
  it("shows every figure of both methods and their difference (shown layer)", () => {
    const result = calculateProcessCosting(ma8.inputs);
    expect(result).toEqual(ma8.expected);
    expect(JSON.stringify(result)).toBe(JSON.stringify(ma8.expected));
  });

  it("accounts for 54,480.00 under each method (exact layer)", () => {
    const exact = processCostingExact(ma8.inputs);
    expect(same(exact.totalCost, whole(5_448_000n))).toBe(true);
    for (const which of ["weightedAverage", "fifo"] as const)
      expect(same(accountedFor(method(exact, which)), exact.totalCost)).toBe(true);
  });

  it("differs by +420.00 completed and −420.00 in process, opposite exactly", () => {
    const exact = processCostingExact(ma8.inputs);
    const average = method(exact, "weightedAverage");
    const fifo = method(exact, "fifo");
    const negate = ({ n, d }: Ratio): Ratio => ({ n: -n, d });
    const inProcess = ({ endingWip }: Method) => plus(endingWip.materials, endingWip.conversion);
    const completed = plus(average.completed, negate(fifo.completed));
    const ending = plus(inProcess(average), negate(inProcess(fifo)));
    expect(same(completed, whole(42_000n))).toBe(true);
    expect(same(ending, whole(-42_000n))).toBe(true);
    expect(ma8.expected.difference).toEqual({
      status: "value",
      completed: "420.00",
      endingWip: "-420.00",
    });
  });

  it("keeps the two layers apart: 48.53 × 900 is 43,677.00, the exact cost 43,680.00", () => {
    const fifo = method(processCostingExact(ma8.inputs), "fifo");
    // Exact layer: 43,680 ÷ 900 per unit, times 900, is the exact cost again.
    expect(same(fifo.completed, whole(4_368_000n))).toBe(true);
    // Shown layer: the rounded 48.53 times 900 falls 3.00 short.
    const shown = calculateProcessCosting(ma8.inputs);
    if (shown.status !== "value" || shown.fifo.status !== "value") throw new Error("value");
    expect(shown.fifo.completed.averageUnitCost).toEqual({ status: "value", value: "48.53" });
    const [units = "", cents = ""] = rounding.shownAverage.split(".");
    expect(BigInt(units + cents) * 900n).toBe(4_367_700n);
    expect(rounding.shownTimesUnits).toBe("43677.00");
    expect(shown.fifo.completed.total).toBe(rounding.exactCompleted);
  });

  it("puts the cost per equivalent unit and per unit completed apart (shown layer)", () => {
    const { weightedAverage: average, fifo } = ma8.expected;
    const result = calculateProcessCosting(ma8.inputs);
    if (result.status !== "value" || result.fifo.status !== "value") throw new Error("value");
    expect([result.weightedAverage.unitCost.total, result.fifo.unitCost.total]).toEqual([
      "49.00",
      "51.00",
    ]);
    expect([
      result.weightedAverage.completed.averageUnitCost,
      result.fifo.completed.averageUnitCost,
    ]).toEqual([average.completed.averageUnitCost, fifo.completed.averageUnitCost]);
  });
});

const inputs = (changes: Partial<ProcessCostingInputs>): ProcessCostingInputs => ({
  ...ma8.inputs,
  ...changes,
});

describe("MA-8 edges", () => {
  it("costs both methods when everything available is completed", () => {
    const all = inputs({ unitsCompleted: "1200" });
    const exact = processCostingExact(all);
    expect(calculateProcessCosting(all)).toMatchObject({ status: "value", endingUnits: "0" });
    for (const which of ["weightedAverage", "fifo"] as const)
      expect(same(accountedFor(method(exact, which)), whole(5_448_000n))).toBe(true);
  });

  it.each([
    [{ unitsCompleted: "1201" }, { field: "unitsCompleted", code: "completed_exceeds_available" }],
    [{ openingUnits: "0" }, { field: "openingUnits", code: "opening_cost_without_units" }],
    [
      { openingUnits: "0", openingMaterials: "0", openingConversion: "0", unitsCompleted: "0" },
      { cost: "conversion", code: "zero_equivalent_units" },
    ],
  ])("refuses %j as a whole", (changes, issue) => {
    const all = { ...changes, ...("cost" in issue ? { endingCompletion: "0" } : {}) };
    expect(calculateProcessCosting(inputs(all))).toEqual({ status: "invalid", issues: [issue] });
  });

  it("gives the same figures by both methods without opening work in process", () => {
    const fresh = inputs({ openingUnits: "0", openingMaterials: "0", openingConversion: "0" });
    const result = calculateProcessCosting(fresh);
    if (result.status !== "value" || result.fifo.status !== "value") throw new Error("value");
    const { equivalentUnits, unitCost, endingWip, completed } = result.weightedAverage;
    expect(result.fifo).toMatchObject({ equivalentUnits, unitCost, endingWip });
    expect(result.fifo.completed.total).toBe(completed.total);
    expect(result.difference).toEqual({ status: "value", completed: "0.00", endingWip: "0.00" });
  });

  it("leaves FIFO out when fewer units are completed than were open", () => {
    const result = calculateProcessCosting(notCompleted.inputs);
    expect(result).toMatchObject({
      status: "value",
      endingUnits: notCompleted.endingUnits,
      weightedAverage: {
        completed: { total: notCompleted.weightedCompleted },
        endingWip: { total: notCompleted.weightedEndingWip },
      },
      fifo: { status: "notApplicable", reason: "openingNotCompleted" },
      difference: { status: "notApplicable", reason: "fifoNotApplicable" },
    });
    const exact = processCostingExact(notCompleted.inputs);
    expect(same(accountedFor(method(exact, "weightedAverage")), whole(5_448_000n))).toBe(true);
  });

  it("leaves FIFO out when nothing was started", () => {
    const idle = inputs({ unitsStarted: "0", unitsCompleted: "200" });
    expect(calculateProcessCosting(idle)).toMatchObject({
      status: "value",
      fifo: { status: "notApplicable", reason: "zeroEquivalentUnits" },
      difference: { status: "notApplicable", reason: "fifoNotApplicable" },
    });
  });

  it("costs a month with nothing completed, the average per unit not applicable", () => {
    expect(calculateProcessCosting(none.inputs)).toEqual(none.expected);
    const exact = processCostingExact(none.inputs);
    for (const which of ["weightedAverage", "fifo"] as const)
      expect(same(accountedFor(method(exact, which)), whole(150_000n))).toBe(true);
  });

  it("keeps every digit at the upper bounds", () => {
    const most = "1000000000";
    const cost = "1000000000000";
    const top = {
      ...{ openingUnits: most, unitsStarted: most, unitsCompleted: most },
      ...{ openingCompletion: "100", endingCompletion: "100" },
      ...{ openingMaterials: cost, openingConversion: cost },
      ...{ currentMaterials: cost, currentConversion: cost },
    };
    expect(calculateProcessCosting(top)).toMatchObject({
      endingUnits: most,
      totalCost: "4000000000000.00",
      weightedAverage: {
        unitCost: { total: "2000.00" },
        completed: { total: "2000000000000.00" },
        endingWip: { total: "2000000000000.00" },
      },
      fifo: { completed: { total: "2000000000000.00" }, endingWip: { total: "2000000000000.00" } },
    });
  });
});

describe("MA-8 claims (AUDIT-08, D1158 ③)", () => {
  const shown = (inputs: ProcessCostingInputs) => {
    const result = calculateProcessCosting(inputs);
    if (result.status !== "value" || result.fifo.status !== "value")
      throw new Error("FIFO applies");
    return { average: result.weightedAverage.completed.total, fifo: result.fifo.completed.total };
  };

  it("has opening work in process only when units were open", () => {
    expect(processCostingClaims(ma8.inputs).openingWip).toBe(true);
    expect(processCostingClaims(processCostingNoOpening).openingWip).toBe(false);
  });

  it("allocates differently, alike, or not at all under FIFO", () => {
    expect(processCostingClaims(ma8.inputs).allocation).toBe("different");
    expect(processCostingClaims(processCostingNoOpening).allocation).toBe("same");
    expect(processCostingClaims(processCostingExactTie).allocation).toBe("same");
    expect(processCostingClaims(processCostingElementsCancel).allocation).toBe("same");
    expect(processCostingClaims(none.inputs).allocation).toBe("same");
    expect(processCostingClaims(notCompleted.inputs).allocation).toBe("fifoNotApplicable");
  });

  it("reads the exact allocation, not the totals rounded to the same 16000.01", () => {
    expect(shown(processCostingRoundedTie)).toEqual({ average: "16000.01", fifo: "16000.01" });
    expect(processCostingClaims(processCostingRoundedTie).allocation).toBe("different");
  });
});
