// FAMA-99 (D1365): shared helpers for MA-46's core tests — the task book's sample and its
// contrasts, rule breaks and width cases, the page's calculation of a wire input, its field
// issues as "field code" (or the broken whole-set rule), each plan's rows as its table lists them
// and the answer's sentences in order.
import {
  type CapitalStructureFigures,
  type CapitalStructureInput,
  type ClaimLanguage,
  calculateCapitalStructure,
  capitalStructureClaimFigures,
  capitalStructureClaimText,
  capitalStructureCloseText,
  capitalStructureFactsText,
  capitalStructureMethodText,
  capitalStructureTiedPlans,
} from "@erp/core/contracts/capital-structure";

/** The task book's sample MA-46: EBIT 5,000,000, T 25%, Rf 6%, Rm 10% and three plans. */
export const sample: CapitalStructureInput = {
  ebit: "5000000",
  taxRate: "25",
  riskFree: "6",
  marketReturn: "10",
  debt1: "0",
  debtRate1: "0",
  beta1: "1.2",
  debt2: "10000000",
  debtRate2: "8",
  beta2: "1.3",
  debt3: "20000000",
  debtRate3: "10",
  beta3: "1.8",
};

/** The sample with only the given fields changed, as the task book's contrasts are written. */
export const variant = (changes: Partial<CapitalStructureInput>): CapitalStructureInput => ({
  ...sample,
  ...changes,
});

/** One plan's inputs: debt at market value, pre-tax cost of debt and beta. */
type PlanInputs = readonly [debt: string, debtRate: string, beta: string];
/** Plans 1 to 3 from the given plans' inputs, in that order. */
const plans = (
  [debt1, debtRate1, beta1]: PlanInputs,
  [debt2, debtRate2, beta2]: PlanInputs,
  [debt3, debtRate3, beta3]: PlanInputs,
) => ({ debt1, debtRate1, beta1, debt2, debtRate2, beta2, debt3, debtRate3, beta3 });

/** The sample's plans 1 to 3, then case a's plans 2 and 3, whose betas rise fast with debt. */
const noDebt: PlanInputs = ["0", "0", "1.2"];
const someDebt: PlanInputs = ["10000000", "8", "1.3"];
const mostDebt: PlanInputs = ["20000000", "10", "1.8"];
const steepSome: PlanInputs = ["10000000", "8", "2"];
const steepMost: PlanInputs = ["20000000", "10", "2.5"];
const max = "999999999.99";

/** The task book's contrasts, boundary witnesses, rule breaks and width cases as changes. */
export const contrasts = {
  a: { beta2: "2", beta3: "2.5" },
  b: { beta3: "1.5" },
  c: { debt3: "10000000", debtRate3: "9.5", beta3: "1.2" },
  d: { debt2: "0", debtRate2: "0", beta2: "1.2", beta3: "2.5" },
  e: plans(someDebt, noDebt, mostDebt),
  f: plans(steepSome, noDebt, steepMost),
  g: plans(steepSome, steepMost, noDebt),
  h: plans(mostDebt, noDebt, someDebt),
  r: { debt3: "10426136.37", debtRate3: "8", beta3: "1.32" },
  k: { debt1: "5000000", debtRate1: "5" },
  w: {
    ebit: max,
    taxRate: "0",
    riskFree: "0",
    marketReturn: "0.01",
    ...plans([max, "0", "0.01"], ["0", "30", "0.01"], [max, "30", "5"]),
  },
  wp: {
    ebit: "0.01",
    taxRate: "50",
    riskFree: "20",
    marketReturn: "40",
    ...plans(["0", "30", "5"], ["0", "0", "0.01"], ["0.01", "30", "5"]),
  },
  x1: { marketReturn: "6" },
  x2: { marketReturn: "5" },
  x3: { debtRate3: "25" },
  x4: { debt2: "70000000" },
  x5: { marketReturn: "6", debtRate3: "25" },
  x3p: { debtRate3: "24.99" },
} as const satisfies Record<string, Partial<CapitalStructureInput>>;
export type ContrastName = keyof typeof contrasts;

/** The input of a named contrast. */
export const contrast = (name: ContrastName) => variant(contrasts[name]);

/** The figures of a valid input that keeps both whole-set rules. */
export function figuresOf(input: CapitalStructureInput): CapitalStructureFigures {
  const result = calculateCapitalStructure(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** Each field issue as "field code", or the broken whole-set rule; empty when valid. */
export function codesOf(input: Partial<CapitalStructureInput>): string[] {
  const result = calculateCapitalStructure(input as CapitalStructureInput);
  if (result.status === "fieldIssues")
    return result.issues.map(({ field, code }) => `${field} ${code}`);
  return result.status === "invalid" ? result.issues.map(({ code }) => code) : [];
}

/** Each plan's rows top to bottom after its debt: Ks, equity value, enterprise value, WACC. */
export function rowsOf(input: CapitalStructureInput) {
  const figures = figuresOf(input);
  return [figures.plan1, figures.plan2, figures.plan3].map((plan) => [
    plan.costOfEquity,
    plan.equityValue,
    plan.enterpriseValue,
    plan.weightedAverageCost,
  ]);
}

/** The answer's sentences in order: facts, method, the best and leverage claims, the close. */
export function sentencesOf(language: ClaimLanguage, input: CapitalStructureInput) {
  const result = figuresOf(input);
  const figures = capitalStructureClaimFigures(result, input);
  const tied = capitalStructureTiedPlans(input);
  return [
    capitalStructureFactsText(language, figures),
    capitalStructureMethodText(language, figures),
    ...capitalStructureClaimText(language, result.claims, figures, tied),
    capitalStructureCloseText(language, figures),
  ];
}
