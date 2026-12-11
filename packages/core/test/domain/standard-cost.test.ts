// FAMA-07 (D863): the pure standard cost variance calculation against MA-2's hand-calculated
// constants, a seeded random balance check and one case per issue code.
import { describe, expect, it } from "vitest";
import {
  DomainError,
  minorDecimal,
  type StandardCostInputs,
  standardCostVariances,
  checkedVarianceAccounts,
  varianceKinds,
  varianceLines,
  shownVariances,
  standardCostVerdicts,
} from "../../src/domain/index.ts";
import { ma2Rounding, ma2StandardCost, type StandardCostCase } from "../../src/textbook/index.ts";

function calculated(inputs: StandardCostInputs, scale = 2) {
  const result = standardCostVariances(inputs, scale);
  const text = (value: bigint) => minorDecimal(value, scale);
  return {
    standard: {
      materials: text(result.standard.materials),
      labour: text(result.standard.labour),
      total: text(result.standard.materials + result.standard.labour),
    },
    actual: {
      materials: text(result.actual.materials),
      labour: text(result.actual.labour),
      total: text(result.actual.materials + result.actual.labour),
    },
    variances: Object.fromEntries(
      varianceKinds.map((kind) => [kind, text(result.variances[kind])]),
    ),
    lines: varianceLines(result).map(({ role, debit, credit }) => ({
      role,
      debit: text(debit),
      credit: text(credit),
    })),
  };
}

function issueOf(run: () => unknown) {
  try {
    run();
  } catch (error) {
    if (error instanceof DomainError) return { code: error.code, issue: error.issue };
    throw error;
  }
  throw new Error("expected a DomainError");
}

const expectedOf = ({ expected }: StandardCostCase) => {
  const { total: _total, ...rest } = expected;
  return rest;
};

/** `[verdict, roundingNote]` per variance in `varianceKinds` order, at two places. */
function judged(inputs: StandardCostInputs) {
  const judgements = standardCostVerdicts(inputs, standardCostVariances(inputs, 2).variances);
  return varianceKinds.map((kind) => [judgements[kind].verdict, judgements[kind].roundingNote]);
}

describe("standard cost verdicts on the unrounded variance (AUDIT-07 MA2-1, D1157)", () => {
  it("calls the rounding example's −0.01 price variance even, with a rounding note", () => {
    expect(judged(ma2Rounding.inputs)).toEqual([
      ["even", true],
      ["unfavourable", false],
      ["even", false],
      ["even", false],
    ]);
  });

  it("calls a labour rate 0.0004 above standard unfavourable although it shows 0.00", () => {
    const inputs = { ...ma2Rounding.inputs, actualRate: "1.0004" };
    expect(standardCostVariances(inputs, 2).variances.labourRate).toBe(0n);
    expect(judged(inputs)[2]).toEqual(["unfavourable", true]);
  });

  it("judges a price only 0.001 above standard unfavourable, noting the 0.00 shown", () => {
    const inputs = {
      ...ma2Rounding.inputs,
      standardPrice: "1",
      actualQuantity: "1",
      actualPrice: "1.001",
    };
    expect(standardCostVariances(inputs, 2).variances.materialsPrice).toBe(0n);
    expect(judged(inputs)[0]).toEqual(["unfavourable", true]);
  });

  it("gives each shown variance its kind, amount, verdict and note", () => {
    const { variances } = standardCostVariances(ma2Rounding.inputs, 2);
    expect(shownVariances(ma2Rounding.inputs, variances, 2)[0]).toEqual({
      kind: "materialsPrice",
      amount: "-0.01",
      verdict: "even",
      roundingNote: true,
    });
  });
});

describe("standard cost variances (FAMA-07, D863)", () => {
  it("matches MA-2's hand-calculated variances and entry", () => {
    expect(calculated(ma2StandardCost.inputs)).toEqual(expectedOf(ma2StandardCost));
    expect(judged(ma2StandardCost.inputs)).toEqual([
      ["favourable", false],
      ["unfavourable", false],
      ["unfavourable", false],
      ["unfavourable", false],
    ]);
  });

  it("matches the rounding example: labour lines left out, 1.02 on each side", () => {
    const result = calculated(ma2Rounding.inputs);
    expect(result).toEqual(expectedOf(ma2Rounding));
    const debit = result.lines.reduce((sum, line) => sum + Number(line.debit), 0);
    expect(debit.toFixed(2)).toBe(ma2Rounding.expected.total);
  });

  it("balances and sums the variances to actual − standard for 200 seeded inputs", () => {
    let seed = 20260863;
    const next = (limit: number) => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed % limit;
    };
    const amount = () => `${1 + next(5000)}.${String(next(10000)).padStart(4, "0")}`;
    for (let run = 0; run < 200; run += 1) {
      const scale = next(5);
      const inputs: StandardCostInputs = {
        units: String(1 + next(1000)),
        standardQuantity: amount(),
        standardPrice: amount(),
        actualQuantity: amount(),
        actualPrice: amount(),
        standardHours: amount(),
        standardRate: amount(),
        actualHours: amount(),
        actualRate: amount(),
      };
      const result = standardCostVariances(inputs, scale);
      const lines = varianceLines(result);
      const sum = (side: "debit" | "credit") =>
        lines.reduce((total, line) => total + line[side], 0n);
      expect(sum("debit"), JSON.stringify({ inputs, scale })).toBe(sum("credit"));
      const variances = varianceKinds.reduce((total, kind) => total + result.variances[kind], 0n);
      const actual = result.actual.materials + result.actual.labour;
      const standard = result.standard.materials + result.standard.labour;
      expect(variances).toBe(actual - standard);
    }
  });

  it("calls a zero variance even and leaves its line out", () => {
    const base = { ...ma2StandardCost.inputs, actualQuantity: "2000", actualPrice: "15" };
    const inputs = { ...base, actualHours: "500", actualRate: "40" };
    const result = calculated(inputs);
    expect(result.variances).toEqual({
      materialsPrice: "0.00",
      materialsQuantity: "0.00",
      labourRate: "0.00",
      labourEfficiency: "0.00",
    });
    expect(judged(inputs)).toEqual([
      ["even", false],
      ["even", false],
      ["even", false],
      ["even", false],
    ]);
    expect(result.lines).toEqual([
      { role: "productionCost", debit: "50000.00", credit: "0.00" },
      { role: "materials", debit: "0.00", credit: "30000.00" },
      { role: "wages", debit: "0.00", credit: "20000.00" },
    ]);
  });

  it.each([
    [
      "labour rounding to 0",
      {
        units: "1",
        standardQuantity: "2",
        standardPrice: "15",
        actualQuantity: "2.1",
        actualPrice: "14.5",
        standardHours: "1",
        standardRate: "0.001",
        actualHours: "1",
        actualRate: "0.001",
      },
    ],
    [
      "everything rounding to 0",
      {
        units: "1",
        standardQuantity: "0.0001",
        standardPrice: "0.0001",
        actualQuantity: "0.0001",
        actualPrice: "0.0001",
        standardHours: "0.0001",
        standardRate: "0.0001",
        actualHours: "0.0001",
        actualRate: "0.0001",
      },
    ],
  ])("rejects %s as rounds_to_zero", (_name, inputs) => {
    const issue = issueOf(() => varianceLines(standardCostVariances(inputs, 2)));
    expect(issue).toEqual({
      code: "INVALID_INPUT",
      issue: { scope: "variance", path: "inputs", rule: "rounds_to_zero" },
    });
  });

  it.each([
    ["units", "0", "units_not_positive"],
    ["units", "1.5", "units_not_positive"],
    ["units", "1000001", "input_too_large"],
    ["standardPrice", "-1", "input_not_positive"],
    ["standardPrice", "0", "input_not_positive"],
    ["actualPrice", "1.00001", "too_many_decimals"],
    ["actualQuantity", "1000000000.0001", "input_too_large"],
  ])("rejects %s = %s as %s", (key, value, rule) => {
    const inputs = { ...ma2StandardCost.inputs, [key]: value };
    expect(issueOf(() => standardCostVariances(inputs, 2)).issue).toEqual({
      scope: "variance",
      path: `inputs.${key}`,
      rule,
    });
  });

  it("rejects a line beyond the safe integer as amount_too_large", () => {
    const inputs = {
      ...ma2StandardCost.inputs,
      units: "1000000",
      standardQuantity: "1000000000",
      standardPrice: "1000000000",
    };
    expect(issueOf(() => varianceLines(standardCostVariances(inputs, 2))).issue).toEqual({
      scope: "variance",
      path: "inputs",
      rule: "amount_too_large",
    });
  });

  it("names the later of two equal accounts as duplicate_account", () => {
    const accounts = {
      productionCost: "5001",
      materialsPrice: "5101",
      materialsQuantity: "5102",
      labourRate: "5103",
      labourEfficiency: "5104",
      materials: "1403",
      wages: "5101",
    };
    expect(issueOf(() => checkedVarianceAccounts(accounts)).issue).toEqual({
      scope: "variance",
      path: "accounts.wages",
      rule: "duplicate_account",
    });
  });
});
