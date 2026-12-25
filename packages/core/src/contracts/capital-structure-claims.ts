// FAMA-99 (D1365): MA-46's two claims, decided only here and only on exact values. Every
// enterprise value is an exact fraction with a positive denominator, so each comparison is the
// sign of a cross product. The page, the demo answer and the Copilot instruction read
// `result.claims` and never judge again.

/** Every value each claim can take. */
export const capitalStructureClaimValues = {
  best: ["plan1", "plan2", "plan3", "tie"],
  leverage: ["adds", "none"],
} as const;
export type CapitalStructureBest = (typeof capitalStructureClaimValues)["best"][number];
export type CapitalStructureLeverage = (typeof capitalStructureClaimValues)["leverage"][number];

export interface CapitalStructureClaims {
  /** The plan with the exactly highest enterprise value, or `tie` when two or three share it. */
  readonly best: CapitalStructureBest;
  /** Whether the highest value exceeds the best value among the least-debt plans. */
  readonly leverage: CapitalStructureLeverage;
}

/** The three plans in order. */
export const capitalStructurePlans = ["plan1", "plan2", "plan3"] as const;
export type CapitalStructurePlan = (typeof capitalStructurePlans)[number];

/** An exact fraction; the denominator is positive. */
export interface CapitalStructureRatio {
  readonly numerator: bigint;
  readonly denominator: bigint;
}

/** One plan's debt in cents and exact enterprise value in cents. */
export interface CapitalStructureBasis {
  readonly debt: bigint;
  readonly enterpriseValue: CapitalStructureRatio;
}

/** The claims, the plans sharing the highest value and the exact gain over the least-debt plan. */
export interface CapitalStructureDecision {
  readonly claims: CapitalStructureClaims;
  readonly bestPlans: readonly CapitalStructurePlan[];
  readonly leverageGain: CapitalStructureRatio;
}

/** sign(a − b) for two fractions with positive denominators. */
const compare = (a: CapitalStructureRatio, b: CapitalStructureRatio) => {
  const difference = a.numerator * b.denominator - b.numerator * a.denominator;
  return difference > 0n ? 1 : difference < 0n ? -1 : 0;
};

const highest = (values: readonly CapitalStructureRatio[]) =>
  values.reduce((top, value) => (compare(value, top) > 0 ? value : top));

/** The two claims and the gain from the three plans' exact values, in plan order. */
export function capitalStructureClaims(
  bases: Readonly<Record<CapitalStructurePlan, CapitalStructureBasis>>,
): CapitalStructureDecision {
  const plans = capitalStructurePlans.map((plan) => ({ plan, ...bases[plan] }));
  const top = highest(plans.map((plan) => plan.enterpriseValue));
  const bestPlans = plans
    .filter((plan) => compare(plan.enterpriseValue, top) === 0)
    .map((plan) => plan.plan);
  const leastDebt = plans
    .map((plan) => plan.debt)
    .reduce((least, debt) => (debt < least ? debt : least));
  const base = highest(
    plans.filter((plan) => plan.debt === leastDebt).map((plan) => plan.enterpriseValue),
  );
  const leverageGain = {
    numerator: top.numerator * base.denominator - base.numerator * top.denominator,
    denominator: top.denominator * base.denominator,
  };
  return {
    claims: {
      best: bestPlans.length === 1 ? (bestPlans[0] as CapitalStructurePlan) : "tie",
      leverage: leverageGain.numerator > 0n ? "adds" : "none",
    },
    bestPlans,
    leverageGain,
  };
}
