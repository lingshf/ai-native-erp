// FAMA-97 (D1362): shared helpers for MA-45's core tests — the task book's sample and its
// variants, the page's calculation of a wire input, its field issues as "field code" (or the broken
// whole-set rule), and each project's column as the task book's table lists it.
import {
  calculateUnequalLifeProjects,
  type UnequalLifeProjectsFigures,
  type UnequalLifeProjectsInput,
} from "@erp/core/contracts/unequal-life-projects";

/** The task book's sample MA-45: A 100,000 / 45,000 / 3 years; B 160,000 / 40,000 / 6; k 10%. */
export const sample: UnequalLifeProjectsInput = {
  investmentA: "100000",
  annualCashFlowA: "45000",
  lifeA: "3",
  investmentB: "160000",
  annualCashFlowB: "40000",
  lifeB: "6",
  discountRate: "10",
};

/** The sample with only the given fields changed, as the task book's contrasts are written. */
export const variant = (changes: Partial<UnequalLifeProjectsInput>): UnequalLifeProjectsInput => ({
  ...sample,
  ...changes,
});

const max = "9999999.99";
/** Lives 1 and 2 at 10%, as d and e share them. */
const shortLives = {
  investmentA: "100000",
  lifeA: "1",
  investmentB: "210000",
  lifeB: "2",
  discountRate: "10",
} as const;

/** The task book's contrasts, rule breaks and width cases, each as its changes to the sample. */
export const contrasts = {
  a: { investmentB: "170000" },
  b: { investmentB: "140000" },
  c: {
    investmentA: "160000",
    annualCashFlowA: "40000",
    lifeA: "6",
    investmentB: "100000",
    annualCashFlowB: "45000",
    lifeB: "3",
  },
  d: { ...shortLives, annualCashFlowA: "110000", annualCashFlowB: "121000" },
  e: { ...shortLives, annualCashFlowA: "120000", annualCashFlowB: "131000" },
  f: { investmentA: "120000", investmentB: "180000" },
  g: { investmentA: "115000", investmentB: "179000" },
  h: { investmentB: "174210.43" },
  i: { investmentA: "111908.35" },
  x1: { lifeB: "3" },
  x1p: { lifeA: "20", lifeB: "20" },
  w: {
    investmentA: "0.01",
    annualCashFlowA: max,
    lifeA: "20",
    investmentB: max,
    annualCashFlowB: "0.01",
    lifeB: "19",
    discountRate: "1",
  },
  w2: {
    investmentA: "0.01",
    annualCashFlowA: max,
    lifeA: "11",
    investmentB: max,
    annualCashFlowB: "0.01",
    lifeB: "1",
    discountRate: "1",
  },
  wp: {
    investmentA: max,
    annualCashFlowA: "0.01",
    lifeA: "1",
    investmentB: "0.01",
    annualCashFlowB: "0.01",
    lifeB: "2",
    discountRate: "50",
  },
} as const satisfies Record<string, Partial<UnequalLifeProjectsInput>>;
export type ContrastName = keyof typeof contrasts;

/** The input of a named contrast. */
export const contrast = (name: ContrastName) => variant(contrasts[name]);

/** The figures of a valid input that keeps the whole-set rule. */
export function figuresOf(input: UnequalLifeProjectsInput): UnequalLifeProjectsFigures {
  const result = calculateUnequalLifeProjects(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** Each field issue as "field code", or the broken whole-set rule; empty when valid. */
export function codesOf(input: Partial<UnequalLifeProjectsInput>): string[] {
  const result = calculateUnequalLifeProjects(input as UnequalLifeProjectsInput);
  if (result.status === "fieldIssues")
    return result.issues.map(({ field, code }) => `${field} ${code}`);
  return result.status === "invalid" ? result.issues.map(({ code }) => code) : [];
}

/** One project's column top to bottom: factor, NPV, annuity, times invested, chained NPV. */
export function column(input: UnequalLifeProjectsInput, side: "projectA" | "projectB") {
  const p = figuresOf(input)[side];
  return [
    p.annuityFactor,
    p.netPresentValue,
    p.equivalentAnnuity,
    p.timesInvested,
    p.commonPeriodValue,
  ];
}

/** "-3091.66" → "-3,091.66", as the answers group; the places ("2.4869") stay ungrouped. */
export function grouped(value: string): string {
  const [whole = "", fraction] = value.split(".");
  const digits = whole.replace(/\B(?=(\d{3})+$)/gu, ",");
  return fraction === undefined ? digits : `${digits}.${fraction}`;
}
