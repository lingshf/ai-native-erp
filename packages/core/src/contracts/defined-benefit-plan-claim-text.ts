import type {
  DefinedBenefitPlanClaims,
  DefinedBenefitPlanRemeasurement,
} from "./defined-benefit-plan-claims.ts";

// FAMA-84 (D1326 ⑤, S63 rule 31, D1253 ②): the words for each claim value and the teaching
// paragraph, in Chinese and English, word for word as the PO's recompute script
// (recompute-fama84.py, CLAIM, OBLIGATION, ASSETS and TEACHING) counts them. The page, the demo
// answer and the Copilot instruction take their sentences from here, chosen only by
// `result.claims` and the signs of the two remeasurement parts. Every amount is quoted without
// its sign; the words carry the direction.

export type ClaimLanguage = "zh" | "en";
/** The sign of an amount: above, below or at zero. */
export type DefinedBenefitPlanDirection = "up" | "down" | "zero";
type Direction = DefinedBenefitPlanDirection;
/** The figures the sentences quote, already without sign and formatted for the language. */
export interface DefinedBenefitPlanClaimFigures {
  /** |OCI|: the remeasurement in other comprehensive income. */
  readonly remeasurement: string;
  /** |AGL| and its sign: an actuarial loss is up. */
  readonly actuarial: string;
  readonly actuarialDirection: Direction;
  /** |RA| and its sign: a return above interest income is up. */
  readonly assetReturn: string;
  readonly assetReturnDirection: Direction;
}
type Say = (amount: string) => string;
interface Language {
  readonly claim: Record<DefinedBenefitPlanRemeasurement, (oci: string, parts: string) => string>;
  /** How the two parts join inside the claim sentence. */
  readonly partSeparator: string;
  readonly obligation: Record<Direction, Say>;
  readonly assets: Record<Direction, Say>;
  readonly teaching: readonly string[];
}

const zh: Language = {
  claim: {
    loss: (oci, parts) => `重新计量为损失 ${oci}，计入其他综合收益，以后不转入损益：${parts}。`,
    gain: (oci, parts) => `重新计量为利得 ${oci}，计入其他综合收益，以后不转入损益：${parts}。`,
    none: (_oci, parts) => `重新计量合计为 0.00，其他综合收益不变：${parts}。`,
  },
  partSeparator: "，",
  obligation: {
    up: (x) => `义务的精算损失 ${x}`,
    down: (x) => `义务的精算利得 ${x}`,
    zero: () => "义务没有精算利得或损失",
  },
  assets: {
    up: (x) => `计划资产回报比利息收入多 ${x}`,
    down: (x) => `计划资产回报比利息收入少 ${x}`,
    zero: () => "计划资产回报等于利息收入",
  },
  teaching: [
    "设定受益计划的净负债等于设定受益义务现值减计划资产公允价值。",
    "当期服务成本与净利息（期初净负债乘以折现率，即利息费用减利息收入）计入当期损益。",
    "精算利得或损失与计划资产回报扣除利息收入后的部分属于重新计量，计入其他综合收益，以后不得转入损益。",
  ],
};

const en: Language = {
  claim: {
    loss: (oci, parts) =>
      `Remeasurements are a loss of ${oci}, in other comprehensive income and never reclassified: ${parts}.`,
    gain: (oci, parts) =>
      `Remeasurements are a gain of ${oci}, in other comprehensive income and never reclassified: ${parts}.`,
    none: (_oci, parts) =>
      `Remeasurements net to 0.00, so other comprehensive income is unchanged: ${parts}.`,
  },
  partSeparator: "; ",
  obligation: {
    up: (x) => `an actuarial loss of ${x} on the obligation`,
    down: (x) => `an actuarial gain of ${x} on the obligation`,
    zero: () => "no actuarial gain or loss on the obligation",
  },
  assets: {
    up: (x) => `plan assets returned ${x} more than interest income`,
    down: (x) => `plan assets returned ${x} less than interest income`,
    zero: () => "plan assets returned exactly interest income",
  },
  teaching: [
    "The net defined benefit liability is the present value of the obligation less the fair value of plan assets.",
    "Service cost and net interest (the opening net liability times the discount rate) go to profit or loss.",
    "Actuarial gains and losses and the return on plan assets excluding interest income are remeasurements, in other comprehensive income and never reclassified.",
  ],
};

const words = { zh, en } as const;

/** The teaching paragraph's three sentences, the same on every surface. */
export const definedBenefitPlanTeaching = (language: ClaimLanguage) => words[language].teaching;

/** The shown result the sentences read: the remeasurement and its two parts, signed. */
export interface DefinedBenefitPlanClaimSource {
  readonly otherComprehensiveIncome: string;
  readonly actuarialLoss: string;
  readonly returnExcludingInterest: string;
}

const unsigned = (value: string) => value.replace(/^-/u, "");
const direction = (value: string): Direction => {
  if (value.startsWith("-")) return "down";
  return /[1-9]/u.test(value) ? "up" : "zero";
};

/**
 * The figures the sentences quote: each signed decimal from the result without its sign, passed
 * through `format` (the page groups digits), and the directions of the two parts.
 */
export function definedBenefitPlanClaimFigures(
  result: DefinedBenefitPlanClaimSource,
  format: (value: string) => string = (value) => value,
): DefinedBenefitPlanClaimFigures {
  return {
    remeasurement: format(unsigned(result.otherComprehensiveIncome)),
    actuarial: format(unsigned(result.actuarialLoss)),
    actuarialDirection: direction(result.actuarialLoss),
    assetReturn: format(unsigned(result.returnExcludingInterest)),
    assetReturnDirection: direction(result.returnExcludingInterest),
  };
}

/** The claim sentence for the result's remeasurement, naming both of its parts. */
export function definedBenefitPlanClaimText(
  language: ClaimLanguage,
  claims: DefinedBenefitPlanClaims,
  figures: DefinedBenefitPlanClaimFigures,
): string {
  const say = words[language];
  const parts = [
    say.obligation[figures.actuarialDirection](figures.actuarial),
    say.assets[figures.assetReturnDirection](figures.assetReturn),
  ].join(say.partSeparator);
  return say.claim[claims.remeasurement](figures.remeasurement, parts);
}
