import { describe, expect, it } from "vitest";
import {
  calculateFlexibleBudget,
  flexibleBudgetInputKeys,
  flexibleBudgetInputSchema,
  type FlexibleBudgetInputs,
} from "@erp/core/application";
import { ma2StandardCost, ma5FlexibleBudget as ma5 } from "@erp/core/textbook";
import { flexibleBudgetClaims } from "@erp/core/contracts/flexible-budget";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import { openApiDocument } from "../../src/contracts/openapi/index.ts";

// FAMA-12 (MA-5, D903): the flexible budget and overhead variances, exactly.
const inputs = ma5.inputs as FlexibleBudgetInputs;
const result = (overrides: Partial<FlexibleBudgetInputs> = {}) => {
  const value = calculateFlexibleBudget({ ...inputs, ...overrides });
  if (value.status !== "result") throw new Error(JSON.stringify(value.issues));
  return value;
};
const cents = (text: string) => BigInt(text.replace(".", ""));

describe("calculateFlexibleBudget", () => {
  it("reproduces both MA-5 tables and every verdict", () => {
    expect(result()).toEqual({ status: "result", ...ma5.expected });
  });

  describe("judges every variance on the unrounded difference (AUDIT-07 MA5-1, D1157)", () => {
    const halfCent = {
      budgetUnits: "1",
      actualUnits: "1",
      standardHoursPerUnit: "1",
      variableOverheadRate: "0.005",
      actualHours: "2",
      actualVariableOverhead: "0.01",
    };
    const overheadOf = (kind: string, value = result(halfCent)) =>
      value.overhead.variances.find((item) => item.kind === kind);

    it("calls a −0.01 spending variance even when AVOH = AH × VOR, with a rounding note", () => {
      expect(overheadOf("variableSpending")).toEqual({
        kind: "variableSpending",
        amount: "-0.01",
        verdict: "even",
        roundingNote: true,
      });
      expect(overheadOf("variableEfficiency")).toMatchObject({
        amount: "0.01",
        verdict: "unfavourable",
        roundingNote: false,
      });
    });

    it("calls an overhead 0.005 above the flexible budget unfavourable although it shows 0.00", () => {
      const row = result(halfCent).rows.find((item) => item.key === "variableOverhead");
      expect(row?.flexibleVariance).toEqual({
        amount: "0.00",
        verdict: "unfavourable",
        roundingNote: true,
      });
      expect(row?.volumeVariance).toEqual({ amount: "0.00", verdict: "even", roundingNote: false });
    });

    it("calls zero fixed overhead variances even, with no note", () => {
      const value = result({ fixedOverheadBudget: "0", actualFixedOverhead: "0" });
      for (const kind of ["fixedSpending", "fixedVolume"])
        expect(overheadOf(kind, value)).toEqual({
          kind,
          amount: "0.00",
          verdict: "even",
          roundingNote: false,
        });
    });
  });

  it("splits a fixed overhead budget at the cent: 10,000 over 3 budget hours, 1 standard hour", () => {
    const { overhead } = result({
      budgetUnits: "3",
      actualUnits: "1",
      standardHoursPerUnit: "1",
      fixedOverheadBudget: "10000",
    });
    expect(overhead.appliedFixed).toBe("3333.33");
    expect(overhead.variances.find((item) => item.kind === "fixedVolume")?.amount).toBe("6666.67");
  });

  it("agrees with MA-2: each flexible budget variance is that sample's two variances", () => {
    const { materialsPrice, materialsQuantity, labourRate, labourEfficiency } =
      ma2StandardCost.expected.variances;
    const rows = result().rows;
    const flexible = (key: string) => rows.find((row) => row.key === key)?.flexibleVariance.amount;
    expect(cents(flexible("materials") ?? "")).toBe(
      cents(materialsPrice) + cents(materialsQuantity),
    );
    expect(cents(flexible("labor") ?? "")).toBe(cents(labourRate) + cents(labourEfficiency));
  });

  it("names each field outside its rule and accepts the edge values", () => {
    expect(
      calculateFlexibleBudget({
        ...inputs,
        budgetUnits: "0",
        standardHoursPerUnit: "0.0000001",
        actualPrice: "88.001",
        actualMaterial: "1000000000000.01",
        actualHours: "1000000000000.000001",
        actualFixedOverhead: "-0.01",
      }),
    ).toEqual({
      status: "invalid",
      issues: [
        { key: "budgetUnits", code: "not_positive" },
        { key: "actualPrice", code: "invalid_decimal" },
        { key: "standardHoursPerUnit", code: "invalid_decimal" },
        { key: "actualMaterial", code: "too_large" },
        { key: "actualHours", code: "too_large" },
        { key: "actualFixedOverhead", code: "invalid_decimal" },
      ],
    });
    const edges = {
      budgetUnits: "0.000001",
      standardHoursPerUnit: "0.000001",
      actualUnits: "0",
      actualPrice: "88.01",
      actualMaterial: "1000000000000",
      actualHours: "1000000000000.000000",
    };
    expect(result(edges).status).toBe("result");
  });

  it("accepts exactly the fourteen fields in the request schema", () => {
    expect(flexibleBudgetInputSchema.safeParse(inputs).success).toBe(true);
    const { actualHours: _, ...thirteen } = inputs;
    for (const value of [
      thirteen,
      { ...inputs, operatingProfit: "1" },
      { ...inputs, actualHours: 520 },
    ])
      expect(flexibleBudgetInputSchema.safeParse(value).success).toBe(false);
  });

  it("publishes the same fourteen strict fields in OpenAPI (review 6196887673)", () => {
    const { scope } = openApiDocument.components.schemas.AiInterpretRequest.properties;
    const member = scope.oneOf.find(
      (option: { properties: { kind: { const: string } } }) =>
        option.properties.kind.const === "flexibleBudget",
    );
    expect(member.properties.inputs).toMatchObject({
      type: "object",
      required: [...flexibleBudgetInputKeys],
      additionalProperties: false,
    });
    expect(Object.keys(member.properties.inputs.properties)).toEqual([...flexibleBudgetInputKeys]);
  });

  it("keeps every identity for 200 random inputs (seed 20260212)", () => {
    const random = seededRandom(20260212);
    const decimal = (places: number, limit: number) =>
      (random(limit * 10 ** places) / 10 ** places).toFixed(places);
    for (let draw = 0; draw < 200; draw += 1) {
      const sample = Object.fromEntries(
        flexibleBudgetInputKeys.map((key) => [key, decimal(2, 100_000)]),
      ) as Record<string, string>;
      for (const key of ["budgetUnits", "actualUnits", "standardHoursPerUnit", "actualHours"])
        sample[key] = decimal(6, 5_000);
      sample.budgetUnits = String(1 + random(9_999));
      sample.standardHoursPerUnit = ((1 + random(9_999_999)) / 1_000_000).toFixed(6);
      expectIdentities(result(sample as FlexibleBudgetInputs));
    }
  });
});

function expectIdentities({ rows, overhead }: ReturnType<typeof result>) {
  for (const row of rows) {
    expect(cents(row.flexibleVariance.amount) + cents(row.volumeVariance.amount)).toBe(
      cents(row.actual) - cents(row.static),
    );
  }
  const sum = overhead.variances.reduce((total, item) => total + cents(item.amount), 0n);
  expect(sum).toBe(cents(overhead.actual) - cents(overhead.applied));
  expect(sum).toBe(cents(overhead.total.amount));
  const cell = (key: string) => rows.find((row) => row.key === key)?.actual ?? "";
  expect(cents(cell("operatingProfit"))).toBe(
    cents(cell("contribution")) - cents(cell("fixedOverhead")),
  );
}

/** Park–Miller minimal standard generator: a whole number in [0, limit). */
function seededRandom(seed: number): (limit: number) => number {
  let state = seed;
  return (limit) => {
    state = (state * 16_807) % 2_147_483_647;
    return Math.floor((state / 2_147_483_647) * limit);
  };
}

describe("flexibleBudgetClaims (AUDIT-12 MA5-2, D1161)", () => {
  const claimsOf = (overrides: Partial<FlexibleBudgetInputs> = {}) =>
    flexibleBudgetClaims({ ...inputs, ...overrides });
  const fixedOf = (overrides: Partial<FlexibleBudgetInputs>) =>
    claimsOf(overrides).fixedVolumeReason;
  const variableOf = (overrides: Partial<FlexibleBudgetInputs>) =>
    claimsOf(overrides).variableEfficiencyReason;

  it("gives neither reason on the sample, where both variances are unfavourable", () => {
    expect(claimsOf()).toEqual({ fixedVolumeReason: null, variableEfficiencyReason: null });
  });

  it("names no fixed overhead budget first, even when units also equal budget", () => {
    expect(fixedOf({ fixedOverheadBudget: "0", actualFixedOverhead: "0" })).toBe("noFixedOverhead");
    expect(fixedOf({ fixedOverheadBudget: "0" })).toBe("noFixedOverhead");
    expect(fixedOf({ fixedOverheadBudget: "0", actualUnits: "1200" })).toBe("noFixedOverhead");
  });

  it("names units equal to budget, whose volume variance is exactly even", () => {
    expect(fixedOf({ actualUnits: "1200" })).toBe("volumeAsBudgeted");
    const volume = result({ actualUnits: "1200" }).overhead.variances.find(
      (variance) => variance.kind === "fixedVolume",
    );
    expect(volume?.verdict).toBe("even");
  });

  it("names a zero variable rate first, even when hours also equal standard", () => {
    const zeroRate = { variableOverheadRate: "0", actualVariableOverhead: "0" };
    expect(variableOf(zeroRate)).toBe("noVariableRate");
    expect(variableOf({ ...zeroRate, actualHours: "500" })).toBe("noVariableRate");
  });

  it("names hours equal to standard exactly, never a millionth apart", () => {
    expect(variableOf({ actualHours: "500" })).toBe("hoursAsStandard");
    expect(variableOf({ actualHours: "500.000001" })).toBeNull();
  });

  it("gives both reasons together when both hold", () => {
    expect(claimsOf({ actualUnits: "1200", actualHours: "600" })).toEqual({
      fixedVolumeReason: "volumeAsBudgeted",
      variableEfficiencyReason: "hoursAsStandard",
    });
    expect(
      claimsOf({ fixedOverheadBudget: "0", actualFixedOverhead: "0", actualHours: "500" }),
    ).toEqual({
      fixedVolumeReason: "noFixedOverhead",
      variableEfficiencyReason: "hoursAsStandard",
    });
  });
});

describe("the flexibleBudget claims hook (AUDIT-12 MA5-2, D1161)", () => {
  const hookFor = (overrides: Partial<FlexibleBudgetInputs> = {}) => {
    const request = { ...inputs, ...overrides };
    return interpretScopes.flexibleBudget.claims?.({
      scope: "flexibleBudget",
      teaching: false,
      language: "en",
      inputs: request,
      result: calculateFlexibleBudget(request),
    });
  };

  it("adds nothing on the sample, so its instruction is unchanged", () => {
    expect(hookFor()).toBe("");
  });

  it("says only the budget is absent, and forbids the capacity reading", () => {
    expect(hookFor({ fixedOverheadBudget: "0" })).toBe(
      "With no fixed overhead budget, the volume variance is zero and says nothing about capacity use. Do not describe the fixed overhead volume variance as capacity used below or above plan.",
    );
  });

  it("says units equal budget without claiming hours or capacity were as planned", () => {
    expect(hookFor({ actualUnits: "1200" })).toBe(
      "Actual units equal budgeted units, so the fixed overhead volume variance is zero. Do not say actual hours or capacity were as planned.",
    );
  });

  it("says each variable reason, after the fixed one when both hold", () => {
    expect(hookFor({ variableOverheadRate: "0", actualVariableOverhead: "0" })).toBe(
      "The variable overhead rate is zero, so the efficiency variance is zero whatever the hours.",
    );
    expect(hookFor({ actualUnits: "1200", actualHours: "600" })).toBe(
      "Actual units equal budgeted units, so the fixed overhead volume variance is zero. Do not say actual hours or capacity were as planned. Actual hours equal standard hours for actual output, so the efficiency variance is zero.",
    );
  });

  it("adds nothing for an invalid result", () => {
    expect(hookFor({ standardHoursPerUnit: "0" })).toBe("");
  });
});
