import type {
  LessorLeaseClaims,
  LessorLeaseClassification,
  LessorLeaseTest,
} from "./lessor-lease-claims.ts";
import { type LessorLeaseInput, lessorLeaseFieldText } from "./lessor-lease-fields.ts";

// FAMA-75 (D1309 ⑥, S63 rule 31, D1253 ②): the words for each claim value, the classification's
// detail sentence and the teaching paragraph, in Chinese and English. The page, the demo answer
// and the Copilot instruction take their sentences from here, chosen only by `result.claims`, so
// the three surfaces cannot say different things.

export type ClaimLanguage = "zh" | "en";
/** The figures the sentences quote, already formatted for the language. */
export interface LessorLeaseClaimFigures {
  /** n, whole periods. */
  readonly periods: string;
  /** L, whole periods. */
  readonly usefulLife: string;
  /** PVp. */
  readonly receiptsPresentValue: string;
  /** FV. */
  readonly fairValue: string;
  /** G, N and UF; empty for an operating lease. */
  readonly grossInvestment: string;
  readonly netInvestment: string;
  readonly unearnedFinanceIncome: string;
  /** P and n × P. */
  readonly rent: string;
  readonly totalRentalIncome: string;
}
type Say = (figures: LessorLeaseClaimFigures) => string;
interface Language {
  readonly term: Record<LessorLeaseTest, Say>;
  readonly presentValue: Record<LessorLeaseTest, Say>;
  readonly detail: Record<LessorLeaseClassification, Say>;
  readonly teaching: readonly string[];
}

const zh: Language = {
  term: {
    met: (f) => `租赁期 ${f.periods} 期达到使用寿命 ${f.usefulLife} 期的 75%，满足租赁期标准。`,
    notMet: (f) =>
      `租赁期 ${f.periods} 期不到使用寿命 ${f.usefulLife} 期的 75%，不满足租赁期标准。`,
  },
  presentValue: {
    met: (f) =>
      `租赁收款额现值 ${f.receiptsPresentValue} 达到公允价值 ${f.fairValue} 的 90%，满足现值标准。`,
    notMet: (f) =>
      `租赁收款额现值 ${f.receiptsPresentValue} 不到公允价值 ${f.fairValue} 的 90%，不满足现值标准。`,
  },
  detail: {
    finance: (f) =>
      `据此分类为融资租赁：租赁投资总额 ${f.grossInvestment}，租赁投资净额 ${f.netInvestment}，未实现融资收益 ${f.unearnedFinanceIncome}。`,
    operating: (f) =>
      `据此分类为经营租赁：每期确认租金收入 ${f.rent}，租赁期合计 ${f.totalRentalIncome}。`,
  },
  teaching: [
    "实质上转移了与资产所有权有关的几乎全部风险和报酬的租赁，出租人分为融资租赁，其余为经营租赁。",
    "融资租赁下，出租人按租赁投资净额（租赁收款额与未担保余值按内含利率折成的现值）入账，投资总额超出净额的部分按实际利率法确认为利息收入。",
    "经营租赁下，出租人保留该资产，按直线法把租金确认为收入。",
  ],
};

const en: Language = {
  term: {
    met: (f) =>
      `The ${f.periods}-period term is at least 75% of the ${f.usefulLife}-period useful life, so the term test is met.`,
    notMet: (f) =>
      `The ${f.periods}-period term is under 75% of the ${f.usefulLife}-period useful life, so the term test is not met.`,
  },
  presentValue: {
    met: (f) =>
      `The receipts' present value of ${f.receiptsPresentValue} is at least 90% of the ${f.fairValue} fair value, so the present-value test is met.`,
    notMet: (f) =>
      `The receipts' present value of ${f.receiptsPresentValue} is under 90% of the ${f.fairValue} fair value, so the present-value test is not met.`,
  },
  detail: {
    finance: (f) =>
      `So it is a finance lease: gross investment ${f.grossInvestment}, net investment ${f.netInvestment}, unearned finance income ${f.unearnedFinanceIncome}.`,
    operating: (f) =>
      `So it is an operating lease: rental income of ${f.rent} each period, ${f.totalRentalIncome} over the term.`,
  },
  teaching: [
    "A lessor classifies a lease as a finance lease if it transfers substantially all the risks and rewards of ownership, and otherwise as an operating lease.",
    "Under a finance lease the lessor carries the net investment, the receipts and unguaranteed residual discounted at the implicit rate, and earns the rest of the gross investment as interest by the effective-interest method.",
    "Under an operating lease the lessor keeps the asset and recognises the rent as income on a straight-line basis.",
  ],
};

const words = { zh, en } as const;

/** The teaching paragraph's three sentences, the same on every surface. */
export const lessorLeaseTeaching = (language: ClaimLanguage) => words[language].teaching;

/** The shown result the sentences read; amounts as decimal strings, null when not shown. */
export interface LessorLeaseClaimSource {
  readonly receiptsPresentValue: string;
  readonly fairValue: string;
  readonly grossInvestment: string | null;
  readonly netInvestment: string | null;
  readonly unearnedFinanceIncome: string | null;
  readonly totalRentalIncome: string;
}
/** The inputs the sentences quote: normalised texts (whole periods, a two-place rent). */
export interface LessorLeaseClaimInputs {
  readonly rent: string;
  readonly periods: string;
  readonly usefulLife: string;
}

/** The inputs the sentences quote from a valid input, normalised: whole periods, a two-place rent. */
export const lessorLeaseClaimInputs = (input: LessorLeaseInput): LessorLeaseClaimInputs => ({
  rent: lessorLeaseFieldText("rent", input.rent),
  periods: lessorLeaseFieldText("periods", input.periods),
  usefulLife: lessorLeaseFieldText("usefulLife", input.usefulLife),
});

/** The figures the sentences quote, each amount passed through `format` (the page groups digits). */
export function lessorLeaseClaimFigures(
  result: LessorLeaseClaimSource,
  inputs: LessorLeaseClaimInputs,
  format: (value: string) => string = (value) => value,
): LessorLeaseClaimFigures {
  const amount = (value: string | null) => (value === null ? "" : format(value));
  return {
    periods: inputs.periods,
    usefulLife: inputs.usefulLife,
    receiptsPresentValue: format(result.receiptsPresentValue),
    fairValue: format(result.fairValue),
    grossInvestment: amount(result.grossInvestment),
    netInvestment: amount(result.netInvestment),
    unearnedFinanceIncome: amount(result.unearnedFinanceIncome),
    rent: format(inputs.rent),
    totalRentalIncome: format(result.totalRentalIncome),
  };
}

/** The claim sentences: the term test, then the present-value test. */
export function lessorLeaseClaimText(
  language: ClaimLanguage,
  claims: LessorLeaseClaims,
  figures: LessorLeaseClaimFigures,
): readonly string[] {
  const table = words[language];
  return [table.term[claims.term](figures), table.presentValue[claims.presentValue](figures)];
}

/** The classification's detail sentence. */
export const lessorLeaseDetailText = (
  language: ClaimLanguage,
  classification: LessorLeaseClassification,
  figures: LessorLeaseClaimFigures,
) => words[language].detail[classification](figures);
