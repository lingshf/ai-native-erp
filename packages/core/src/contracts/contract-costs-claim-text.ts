import type { ContractCostsFigures } from "./contract-costs-calc.ts";
import type {
  ContractCostsClaims,
  ContractCostsExpedient,
  ContractCostsImpairment,
} from "./contract-costs-claims.ts";
import {
  type ContractCostsField,
  type ContractCostsInput,
  contractCostsFields,
  contractCostsFieldText,
} from "./contract-costs-fields.ts";

// FAMA-96 (D1361, S63 rule 31, D1253 ②): the facts, method, claim and closing sentences and the
// teaching paragraph, in Chinese and English, word for word as the PO's recompute script
// (recompute-fama96.py: FACTS, METHOD, EXPEDIENT_TEXT, IMPAIRMENT_TEXT, CLOSE, TEACH) counts
// them. The page, the demo answer and the Copilot instruction take their sentences from here,
// chosen only by `result.claims`. Every figure is passed through the caller's `format`; the
// difference is quoted only by the `none` and `partial` sentences, where it is never negative.

export type ClaimLanguage = "zh" | "en";
/** The shown results the sentences quote. */
const quotedKeys = [
  "expensedToObtain",
  "expensedToFulfil",
  "assetToObtain",
  "assetToFulfil",
  "monthlyToObtain",
  "amortisedToObtain",
  "amortisedToFulfil",
  "carryingTotal",
  "difference",
  "impairmentLoss",
  "carryingAfter",
] as const;
type QuotedKey = (typeof quotedKeys)[number];
/** The shown results the sentences quote. */
export type ContractCostsClaimSource = Pick<ContractCostsFigures, QuotedKey>;
/** The eight inputs as the page echoes them and the quoted results, formatted for the language. */
export type ContractCostsClaimFigures = Readonly<Record<ContractCostsField | QuotedKey, string>>;
type Figures = ContractCostsClaimFigures;
interface Language {
  readonly facts: (f: Figures) => string;
  readonly method: (f: Figures) => string;
  readonly expedient: Record<ContractCostsExpedient, (f: Figures) => string>;
  readonly impairment: Record<ContractCostsImpairment, (f: Figures) => string>;
  readonly total: (f: Figures) => string;
  readonly teaching: readonly string[];
}

const zh: Language = {
  facts: (f) =>
    `增量取得成本 ${f.incrementalCost}，其他取得支出 ${f.otherAcquisitionCost}；满足条件的履约成本 ${f.qualifyingFulfilmentCost}，其他履约支出 ${f.otherFulfilmentCost}；摊销期 ${f.amortisationMonths} 个月，已摊销 ${f.elapsedMonths} 个月；剩余对价 ${f.remainingConsideration}，估计将要发生的成本 ${f.costsToCome}。`,
  method: (f) =>
    `计入当期损益 ${f.expensedToObtain} 与 ${f.expensedToFulfil}；确认为合同取得成本 ${f.assetToObtain}、合同履约成本 ${f.assetToFulfil}，累计摊销 ${f.amortisedToObtain} 与 ${f.amortisedToFulfil}。`,
  expedient: {
    applied: (f) =>
      `摊销期 ${f.amortisationMonths} 个月，不超过一年：增量取得成本 ${f.incrementalCost} 采用简化处理，在发生时计入当期损益，不确认为资产。`,
    capitalised: (f) =>
      `摊销期 ${f.amortisationMonths} 个月，超过一年：增量取得成本 ${f.incrementalCost} 确认为合同取得成本，每月摊销 ${f.monthlyToObtain}。`,
  },
  impairment: {
    nothingToTest: (f) => `减值前账面价值为 ${f.carryingTotal}，不需要减值测试。`,
    none: (f) =>
      `减值前账面价值 ${f.carryingTotal} 不高于剩余对价 ${f.remainingConsideration} 减估计将要发生的成本 ${f.costsToCome} 后的差额 ${f.difference}：不计提减值。`,
    partial: (f) =>
      `减值前账面价值 ${f.carryingTotal} 高于剩余对价 ${f.remainingConsideration} 减估计将要发生的成本 ${f.costsToCome} 后的差额 ${f.difference}：计提减值 ${f.impairmentLoss}，减值后账面价值为 ${f.carryingAfter}。`,
    full: (f) =>
      `剩余对价 ${f.remainingConsideration} 不超过估计将要发生的成本 ${f.costsToCome}：减值前账面价值 ${f.carryingTotal} 全部计提减值。`,
  },
  total: (f) => `减值后合同成本账面价值合计 ${f.carryingAfter}。`,
  teaching: [
    "为取得合同发生的增量成本预期能够收回的，确认为合同取得成本；摊销期不超过一年的，可以在发生时计入当期损益。",
    "为履行合同发生的成本，与合同直接相关、增加了未来用于履约的资源且预期能够收回的，确认为合同履约成本。",
    "两项资产按与相关收入确认相同的基础摊销；账面价值高于剩余对价减估计将要发生的成本的，超出部分计提减值。",
  ],
};

const en: Language = {
  facts: (f) =>
    `To obtain: incremental ${f.incrementalCost}, other ${f.otherAcquisitionCost}; to fulfil: qualifying ${f.qualifyingFulfilmentCost}, other ${f.otherFulfilmentCost}; ${f.amortisationMonths} months, ${f.elapsedMonths} elapsed; consideration left ${f.remainingConsideration}, costs to come ${f.costsToCome}.`,
  method: (f) =>
    `Expensed ${f.expensedToObtain} and ${f.expensedToFulfil}; assets ${f.assetToObtain} and ${f.assetToFulfil}, amortised so far ${f.amortisedToObtain} and ${f.amortisedToFulfil}.`,
  expedient: {
    applied: (f) =>
      `${f.amortisationMonths} months is a year or less: the incremental cost ${f.incrementalCost} is expensed as incurred.`,
    capitalised: (f) =>
      `${f.amortisationMonths} months is over a year: the incremental cost ${f.incrementalCost} is an asset, amortised ${f.monthlyToObtain} a month.`,
  },
  impairment: {
    nothingToTest: (f) =>
      `The carrying amount is ${f.carryingTotal}; there is nothing to test for impairment.`,
    none: (f) =>
      `The carrying amount ${f.carryingTotal} does not exceed ${f.remainingConsideration} less ${f.costsToCome}, which is ${f.difference}: no impairment.`,
    partial: (f) =>
      `The carrying amount ${f.carryingTotal} exceeds ${f.remainingConsideration} less ${f.costsToCome}, which is ${f.difference}: an impairment of ${f.impairmentLoss} leaves ${f.carryingAfter}.`,
    full: (f) =>
      `Consideration left ${f.remainingConsideration} does not exceed costs to come ${f.costsToCome}: all of ${f.carryingTotal} is impaired.`,
  },
  total: (f) => `After impairment the assets total ${f.carryingAfter}.`,
  teaching: [
    "Incremental costs of obtaining a contract are an asset if expected to be recovered; with a period of a year or less they may be expensed.",
    "Costs to fulfil a contract are an asset if directly related, adding resources for future performance and expected to be recovered.",
    "Both are amortised in line with the related revenue; any carrying amount above the consideration left less costs to come is impaired.",
  ],
};

const words = { zh, en } as const;

/** The teaching paragraph's three sentences, the same on every surface. */
export const contractCostsTeaching = (language: ClaimLanguage) => words[language].teaching;

/** The facts sentence: the eight inputs as the answers give them after the opening. */
export const contractCostsFactsText = (language: ClaimLanguage, figures: Figures) =>
  words[language].facts(figures);

/** The method sentence after the facts: what is expensed, capitalised and amortised so far. */
export const contractCostsMethodText = (language: ClaimLanguage, figures: Figures) =>
  words[language].method(figures);

/** The answers' last sentence: the carrying amount of both assets after impairment. */
export const contractCostsTotalText = (language: ClaimLanguage, figures: Figures) =>
  words[language].total(figures);

/** The typed inputs as the page echoes them and the shown results, each passed through `format`. */
export function contractCostsClaimFigures(
  result: ContractCostsClaimSource,
  input: ContractCostsInput,
  format: (value: string) => string = (value) => value,
): ContractCostsClaimFigures {
  const inputs = contractCostsFields.map((field) => [
    field,
    contractCostsFieldText(field, input[field]),
  ]);
  const results = quotedKeys.map((key) => [key, result[key]]);
  const entries = [...inputs, ...results].map(([key, value]) => [key, format(value as string)]);
  return Object.fromEntries(entries) as ContractCostsClaimFigures;
}

/** The two claim sentences: the expedient, then the impairment test. */
export function contractCostsClaimText(
  language: ClaimLanguage,
  claims: ContractCostsClaims,
  figures: ContractCostsClaimFigures,
): readonly [string, string] {
  const say = words[language];
  return [say.expedient[claims.expedient](figures), say.impairment[claims.impairment](figures)];
}
