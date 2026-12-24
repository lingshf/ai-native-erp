// FAMA-93 (D1348 ⑤): MA-43's two claims, decided only here and only on the lowest-cost option's
// exact values. The page, the demo answer and the Copilot instruction read `result.claims` and
// never judge again.

/** Every value each claim can take. */
export const safetyStockClaimValues = {
  safetyStock: ["positive", "none"],
  stockout: ["remaining", "none"],
} as const;
export type SafetyStockLevel = (typeof safetyStockClaimValues)["safetyStock"][number];
export type SafetyStockStockout = (typeof safetyStockClaimValues)["stockout"][number];

export interface SafetyStockClaims {
  /** Whether the lowest-cost option holds any safety stock. */
  readonly safetyStock: SafetyStockLevel;
  /** Whether the lowest-cost option still expects a shortage per order. */
  readonly stockout: SafetyStockStockout;
}

/** What the claims are judged on: the lowest-cost option's exact values, any positive scale. */
export interface SafetyStockClaimBasis {
  readonly safetyStock: bigint;
  readonly expectedShortage: bigint;
}

/** The two claims: each value against zero. */
export function safetyStockClaims(basis: SafetyStockClaimBasis): SafetyStockClaims {
  return {
    safetyStock: basis.safetyStock > 0n ? "positive" : "none",
    stockout: basis.expectedShortage > 0n ? "remaining" : "none",
  };
}
