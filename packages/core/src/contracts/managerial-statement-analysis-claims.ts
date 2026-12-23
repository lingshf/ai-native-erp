import {
  compareSize,
  type ManagerialStatementAnalysisDriver,
  type ManagerialStatementAnalysisSubstitution,
  managerialStatementAnalysisDrivers,
  type Ratio,
  ratioSign,
} from "./managerial-statement-analysis-exact.ts";

// FAMA-89 (D1337 ⑤): MA-41's two claims, decided only here and only on exact values. The page,
// the demo answer and the Copilot instruction read `result.claims` and never judge again.

/** Every value each claim can take. */
export const managerialStatementAnalysisClaimValues = {
  spread: ["positive", "negative", "zero"],
  mainDriver: [...managerialStatementAnalysisDrivers, "tie"],
} as const;
export type ManagerialStatementAnalysisSpread =
  (typeof managerialStatementAnalysisClaimValues)["spread"][number];
export type ManagerialStatementAnalysisMainDriver =
  (typeof managerialStatementAnalysisClaimValues)["mainDriver"][number];

export interface ManagerialStatementAnalysisClaims {
  /** The sign of this year's exact operating spread R₁ − i₁. */
  readonly spread: ManagerialStatementAnalysisSpread;
  /** The effect of unique largest size; any tie for the largest, all zero included, is "tie". */
  readonly mainDriver: ManagerialStatementAnalysisMainDriver;
}

const spreadBySign = { 1: "positive", [-1]: "negative", 0: "zero" } as const;

function mainDriver(
  effects: Readonly<Record<ManagerialStatementAnalysisDriver, Ratio>>,
): ManagerialStatementAnalysisMainDriver {
  const leaders = managerialStatementAnalysisDrivers.filter((driver) =>
    managerialStatementAnalysisDrivers.every(
      (other) => compareSize(effects[driver], effects[other]) >= 0,
    ),
  );
  const [only, ...others] = leaders;
  return only && others.length === 0 ? only : "tie";
}

/** The two claims from this year's exact spread and the exact effects. */
export function managerialStatementAnalysisClaims(
  currentSpread: Ratio,
  substitution: Pick<ManagerialStatementAnalysisSubstitution, "effects">,
): ManagerialStatementAnalysisClaims {
  return {
    spread: spreadBySign[ratioSign(currentSpread)],
    mainDriver: mainDriver(substitution.effects),
  };
}
