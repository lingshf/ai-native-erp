// FAMA-80 (D1316 ⑤, S63 rules 23, 27 and 31): the one place MA-36's claim is decided. The
// calculation (sustainable-growth-calc.ts) calls it once and puts the answer in `result.claims`;
// the page, the demo answer and the Copilot instruction only read it. The claim is judged on the
// exact values by BigInt cross-multiplication, never on the shown ones: a planned growth that
// shows the same as the sustainable rate may still exceed it (case c′). The fourth cell (within
// yet needing more retention) cannot occur: gp ≤ g ⇒ required retention ≤ b ≤ 100%.

/** The claim's values. */
export const sustainableGrowthClaimValues = {
  gap: ["within", "retentionCloses", "retentionCannotClose"],
} as const;
export type SustainableGrowthGap = (typeof sustainableGrowthClaimValues)["gap"][number];

/** What may be said about one result: planned growth against the sustainable rate. */
export interface SustainableGrowthClaims {
  readonly gap: SustainableGrowthGap;
}

/** The exact figures the claim rests on, as whole numbers. */
export interface SustainableGrowthClaimBasis {
  /** R = PM × AT × EM in 10^-8 (return on equity). */
  readonly returnOnEquity: bigint;
  /** N = R × b in 10^-12 (return on equity × retention, below 10^12). */
  readonly retainedReturn: bigint;
  /** gp in 10^-4. */
  readonly plannedGrowth: bigint;
}

const ONE_IN_RATES = 10_000n;
const ONE_IN_ROE = 100_000_000n;
const ONE_IN_RETAINED = 1_000_000_000_000n;

/** gp ≤ g, where g = N ÷ (10^12 − N): equality is within. */
function withinSustainableRate({
  retainedReturn: N,
  plannedGrowth: gp,
}: SustainableGrowthClaimBasis) {
  return gp * (ONE_IN_RETAINED - N) <= ONE_IN_RATES * N;
}

/** gp ÷ [(1 + gp) × ROE] ≤ 100%: equality is closed by retention. */
function retentionSuffices({ returnOnEquity: R, plannedGrowth: gp }: SustainableGrowthClaimBasis) {
  return gp * ONE_IN_ROE <= (ONE_IN_RATES + gp) * R;
}

/** S63 rule 27: MA-36's only claim gate. */
export function sustainableGrowthClaims(
  basis: SustainableGrowthClaimBasis,
): SustainableGrowthClaims {
  if (withinSustainableRate(basis)) return { gap: "within" };
  return { gap: retentionSuffices(basis) ? "retentionCloses" : "retentionCannotClose" };
}
