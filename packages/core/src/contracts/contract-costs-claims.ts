// FAMA-96 (D1361, S63 rules 23, 27 and 31): the one place FA-47's two claims are decided. The
// calculation (contract-costs-calc.ts) calls it once and puts the answer in `result.claims`; the
// page, the demo answer and the Copilot instruction only read it. All eight combinations are
// reachable (the task book's sample and witnesses a–h).

/** Each claim's values. */
export const contractCostsClaimValues = {
  expedient: ["applied", "capitalised"],
  impairment: ["nothingToTest", "none", "partial", "full"],
} as const;
export type ContractCostsExpedient = (typeof contractCostsClaimValues)["expedient"][number];
export type ContractCostsImpairment = (typeof contractCostsClaimValues)["impairment"][number];

/** What may be said about one result: the expedient, and how the impairment test came out. */
export interface ContractCostsClaims {
  readonly expedient: ContractCostsExpedient;
  readonly impairment: ContractCostsImpairment;
}

/** The exact figures the claims read, the two amounts in one exact unit. */
export interface ContractCostsClaimExact {
  /** Whether the period is short enough that the incremental cost is expensed as incurred. */
  readonly expensedAsIncurred: boolean;
  /** The carrying amount of both assets before impairment. */
  readonly carryingTotal: bigint;
  /** The impairment loss, never above the carrying total. */
  readonly impairmentLoss: bigint;
}

function impairment({ carryingTotal, impairmentLoss }: ContractCostsClaimExact) {
  if (carryingTotal === 0n) return "nothingToTest";
  if (impairmentLoss === 0n) return "none";
  return impairmentLoss === carryingTotal ? "full" : "partial";
}

/**
 * S63 rule 27: FA-47's only claim gate, exact. The impairment is compared with the carrying
 * total in the same exact unit, never as shown values.
 */
export function contractCostsClaims(exact: ContractCostsClaimExact): ContractCostsClaims {
  return {
    expedient: exact.expensedAsIncurred ? "applied" : "capitalised",
    impairment: impairment(exact),
  };
}
