// FAMA-87 (D1332) AC 1 and 3: MA-40's hand-calculated sample — its NPV table and both variable
// tables in full — and contrasts b–f, s1, s2, t, n10, g, g′, h, k and w in every NPV-table figure,
// coefficient and claim, keys in order (each title names what its case catches); the annuity
// factor and NPV as the task book's exact fractions; the widest table values of w; the two
// whole-set rules in their order (h′, k′, z, z′, y, x) and their exact edges; the six claim pairs'
// fixed witnesses and the exact boundaries g, g′, h and k. The Claim 渲染清单 is in
// project-sensitivity-claim-text.test.ts.
import {
  calculateProjectSensitivity,
  type ProjectSensitivityInput,
  projectSensitivityAnnuity,
  projectSensitivityRuleCodes,
  projectSensitivityVariables,
} from "@erp/core/contracts/project-sensitivity";
import {
  type ProjectSensitivityContrast,
  ma40Contrasts as contrasts,
  ma40ProjectSensitivity as ma40,
  ma40RuleBreaks,
  withMa40,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  codesOf,
  type Fraction,
  figuresOf,
  grouped,
  npvOf,
  projectOf,
  shownOf,
} from "../support/project-sensitivity.ts";

type Name = "sample" | keyof typeof contrasts;
const guards: Record<Name, string> = {
  sample: "sample: NPV 82,341.62, price first, unit variable cost next, three fragile",
  volumeNext: "b: the margin 60 above v 40 puts volume next, NPV unchanged",
  tied: "c: p = 2v ties volume and unit variable cost",
  robust: "d: every single 10% adverse change leaves NPV positive",
  robustVolumeNext: "e: robust, volume next",
  robustTied: "f: robust and tied",
  lowerCost: "s1: only v 45 turns both claims",
  lowerFixedCost: "s2: only F 100,000 turns the adverse claim",
  untaxed: "t: no tax, no depreciation tax shield",
  tenYears: "n10: ten years, all five fragile",
  priceAtTen: "g: the price coefficient exactly 10 is fragile",
  priceBelowTen: "g′: just below 10, shown 10.00, robust",
  priceAtBound: "h: the price coefficient exactly 10,000 is allowed",
  fixedCostAtBound: "k: the fixed cash cost coefficient exactly -0.1 is allowed",
  widest: "w: every amount at its bound, r 0.01%, ten years",
};
const cases = [["sample", ma40], ...Object.entries(contrasts)].map(
  ([name, example]) => [guards[name as Name], example] as const,
) as [string, ProjectSensitivityContrast][];
const exactNpv = (input: ProjectSensitivityInput) => {
  const project = projectOf(input);
  return npvOf(project, project.values);
};

describe("MA-40 project sensitivity analysis", () => {
  it.each(cases)("%s: every hand-calculated figure and claim, keys in order", (_, example) => {
    expect(JSON.stringify(shownOf(example.inputs))).toBe(JSON.stringify(example.expected));
  });

  it("the sample's break-even and sensitivity tables, all five rows in full", () => {
    expect(JSON.stringify(figuresOf(ma40.inputs).variables)).toBe(JSON.stringify(ma40.variables));
  });

  it("the result's keys in order", () => {
    const figures = figuresOf(ma40.inputs);
    expect(Object.keys(figures)).toEqual([
      ...["status", "contributionMargin", "depreciation", "operatingCashFlow", "annuityFactor"],
      ...["presentValue", "netPresentValue", "variables", "claims"],
    ]);
    expect(Object.keys(figures.variables)).toEqual([...projectSensitivityVariables]);
    for (const row of Object.values(figures.variables))
      expect(Object.keys(row)).toEqual(["breakEven", "change", "npvAtTenPercent", "coefficient"]);
    expect(Object.keys(figures.claims)).toEqual(["runnerUp", "adverseTen"]);
  });

  it("the sample's exact annuity factor 610510/161051 and NPV 13261200000/161051", () => {
    expect(projectSensitivityAnnuity(1_000n, 5n)).toEqual({
      numerator: 610_510n,
      denominator: 161_051n,
    });
    expect(projectOf(ma40.inputs).annuity).toEqual([610_510n, 161_051n]);
    expect(exactNpv(ma40.inputs)).toEqual([13_261_200_000n, 161_051n]);
  });

  it("s2's NPV is the sample's NPV with price up 10%", () => {
    const s2 = figuresOf(contrasts.lowerFixedCost.inputs).netPresentValue;
    expect(s2).toBe(ma40.variables.price.npvAtTenPercent);
  });
});

describe("MA-40 widths (D1332 宽度)", () => {
  const tableValues = (input: ProjectSensitivityInput) =>
    Object.values(figuresOf(input).variables).flatMap(({ breakEven, npvAtTenPercent }) =>
      [breakEven, npvAtTenPercent].map(grouped),
    );
  const widest = (values: readonly string[]) => Math.max(...values.map(({ length }) => length));

  it("w: the widest table values are 16 characters grouped", () => {
    const { variables } = figuresOf(contrasts.widest.inputs);
    expect(grouped(variables.price.npvAtTenPercent)).toBe("1,099,366,657.04");
    expect(grouped(variables.unitVariableCost.npvAtTenPercent)).toBe("-878,524,549.64");
    expect(widest(tableValues(contrasts.widest.inputs))).toBe(16);
  });

  it("the sample's and the other contrasts' table values are at most 12 characters", () => {
    const { widest: _, ...others } = contrasts;
    const inputs = [ma40.inputs, ...Object.values(others).map((example) => example.inputs)];
    expect(widest(inputs.flatMap(tableValues))).toBe(12);
  });
});

describe("MA-40 whole-set rules (h′, k′, z, z′, y, x)", () => {
  const names = ["h′", "k′", "z", "z′", "y", "x"];
  /** recompute-fama87.out.txt: each rule break's exact NPV. */
  const npvs: Fraction[] = [
    [99_989n, 1_100n],
    [9_091n, 10n],
    [0n, 1n],
    [1n, 100n],
    [-169_891_800_000n, 161_051n],
    [-1_665_625n, 27n],
  ];
  const breaks = ma40RuleBreaks.map((example, at) => [names[at], example, npvs[at]] as const);
  const inputsOf = (name: string) => {
    const example = ma40RuleBreaks[names.indexOf(name)];
    if (!example) throw new Error(`no rule break ${name}`);
    return example.inputs;
  };

  it.each(breaks)("%s: the first broken rule, no figures", (_, { inputs, issues }, npv) => {
    expect(calculateProjectSensitivity(inputs)).toEqual({
      status: "invalid",
      issues: issues.map((code) => ({ path: [], code })),
    });
    expect(exactNpv(inputs)).toEqual(npv);
  });

  it("the two rules in order, each witnessed", () => {
    expect(projectSensitivityRuleCodes).toEqual(["npv_not_positive", "sensitivity_out_of_range"]);
    expect(new Set(ma40RuleBreaks.flatMap(({ issues }) => issues))).toEqual(
      new Set(projectSensitivityRuleCodes),
    );
  });

  it("each rule's edge: NPV 0 blocks, 0.01 passes rule 1; |e| 10,000 and 0.1 are allowed", () => {
    const [hPrime, kPrime, z, zPrime] = names.map((name) => codesOf(inputsOf(name)));
    expect([z, zPrime]).toEqual([["npv_not_positive"], ["sensitivity_out_of_range"]]);
    expect([codesOf(contrasts.priceAtBound.inputs), hPrime]).toEqual([
      [],
      ["sensitivity_out_of_range"],
    ]);
    expect([codesOf(contrasts.fixedCostAtBound.inputs), kPrime]).toEqual([
      [],
      ["sensitivity_out_of_range"],
    ]);
  });

  it("p ≤ v always blocks with npv_not_positive, before rule 2 is judged", () => {
    expect(codesOf(withMa40({ price: "60" }))).toEqual(["npv_not_positive"]);
    expect(codesOf(withMa40({ price: "50" }))).toEqual(["npv_not_positive"]);
  });
});

describe("MA-40 claims (D1332 ⑤)", () => {
  it("six fixed witnesses cover every pair: the sample, d, b, e, c and f", () => {
    const { robust, volumeNext, robustVolumeNext, tied, robustTied } = contrasts;
    const witnesses = [ma40, robust, volumeNext, robustVolumeNext, tied, robustTied];
    expect(
      witnesses.map(({ inputs }) => {
        const { runnerUp, adverseTen } = figuresOf(inputs).claims;
        return `${runnerUp}/${adverseTen.kind}`;
      }),
    ).toEqual([
      "unitVariableCost/fragile",
      "unitVariableCost/robust",
      "volume/fragile",
      "volume/robust",
      "tie/fragile",
      "tie/robust",
    ]);
  });

  it("g and g′ both show a price coefficient of 10.00, yet only g is fragile", () => {
    const [g, gPrime] = [contrasts.priceAtTen, contrasts.priceBelowTen].map(({ inputs }) =>
      figuresOf(inputs),
    );
    expect([g?.variables.price.coefficient, gPrime?.variables.price.coefficient]).toEqual([
      "10.00",
      "10.00",
    ]);
    expect([g?.claims.adverseTen, gPrime?.claims.adverseTen]).toEqual([
      { kind: "fragile", variables: ["price"] },
      { kind: "robust", variables: [] },
    ]);
  });

  it("h: price exactly 10,000 and volume exactly 10.00 fragile; k: fixed cost exactly -0.10", () => {
    const h = figuresOf(contrasts.priceAtBound.inputs);
    expect([h.variables.price.coefficient, h.variables.volume.coefficient]).toEqual([
      "10000.00",
      "10.00",
    ]);
    expect(h.claims.adverseTen.variables).toContain("volume");
    const k = figuresOf(contrasts.fixedCostAtBound.inputs);
    expect([k.variables.fixedCost.coefficient, k.variables.fixedCost.change]).toEqual([
      "-0.10",
      "1000.00",
    ]);
  });
});
