// FAMA-95 (D1353): shared helpers for MA-44's core tests — the task book's sample and its
// variants, the page's calculation of a wire input, its field issues as "field code" (or the broken
// whole-set rule), and each column as the task book's tables list it.
import {
  calculateGradualSupply,
  type GradualSupplyFigures,
  type GradualSupplyInput,
} from "@erp/core/contracts/gradual-supply";

/** The task book's sample MA-44: D 3,600, d 10, r 20%; make Km 600, Um 3, p 50; buy Kb 10, Ub 4. */
export const sample: GradualSupplyInput = {
  annualDemand: "3600",
  dailyUsage: "10",
  carryingRate: "20",
  setupCost: "600",
  makeUnitCost: "3",
  dailyOutput: "50",
  orderCost: "10",
  buyUnitPrice: "4",
};

/** The sample with only the given fields changed, as the task book's contrasts are written. */
export const variant = (changes: Partial<GradualSupplyInput>): GradualSupplyInput => ({
  ...sample,
  ...changes,
});

/** The task book's contrasts and width cases, each as its changes to the sample. */
export const contrasts = {
  a: { setupCost: "6" },
  b: { setupCost: "5400" },
  c: { makeUnitCost: "4", setupCost: "200" },
  e: { setupCost: "337.5", buyUnitPrice: "3.24" },
  f: { makeUnitCost: "4", setupCost: "12.5" },
  g: { setupCost: "25", makeUnitCost: "10", dailyOutput: "30" },
  h: { annualDemand: "3721", setupCost: "15.36" },
  t: { setupCost: "82.8", buyUnitPrice: "3.09" },
  o: {
    annualDemand: "1",
    dailyUsage: "0.01",
    carryingRate: "0.01",
    setupCost: "0.01",
    makeUnitCost: "0.01",
    dailyOutput: "0.02",
    orderCost: "0.01",
    buyUnitPrice: "0.01",
  },
  x1: { dailyOutput: "10" },
  x2: { dailyOutput: "9.99" },
  x3: { dailyOutput: "10.01" },
  w: {
    annualDemand: "9999999",
    dailyUsage: "999999.98",
    carryingRate: "0.01",
    setupCost: "999999.99",
    makeUnitCost: "0.01",
    dailyOutput: "999999.99",
    orderCost: "999999.99",
    buyUnitPrice: "999999.99",
  },
  w2: {
    annualDemand: "9999999",
    dailyUsage: "0.01",
    carryingRate: "100",
    setupCost: "999999.99",
    makeUnitCost: "999999.99",
    dailyOutput: "999999.99",
    orderCost: "999999.99",
    buyUnitPrice: "999999.99",
  },
  w3: {
    annualDemand: "9999999",
    dailyUsage: "0.01",
    carryingRate: "0.01",
    setupCost: "999999.99",
    makeUnitCost: "0.01",
    dailyOutput: "0.02",
    orderCost: "999999.99",
    buyUnitPrice: "0.01",
  },
} as const satisfies Record<string, Partial<GradualSupplyInput>>;
export type ContrastName = keyof typeof contrasts;

/** The input of a named contrast. */
export const contrast = (name: ContrastName) => variant(contrasts[name]);

/** The figures of a valid input that keeps the whole-set rule. */
export function figuresOf(input: GradualSupplyInput): GradualSupplyFigures {
  const result = calculateGradualSupply(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** Each field issue as "field code", or the broken whole-set rule; empty when valid. */
export function codesOf(input: Partial<GradualSupplyInput>): string[] {
  const result = calculateGradualSupply(input as GradualSupplyInput);
  if (result.status === "fieldIssues")
    return result.issues.map(({ field, code }) => `${field} ${code}`);
  return result.status === "invalid" ? result.issues.map(({ code }) => code) : [];
}

/** "1440.00" → "1,440.00", as the answers group. */
export const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");
