import type { DebtRestructuringFigures } from "./debt-restructuring-calc.ts";
import type {
  DebtRestructuringClaims,
  DebtRestructuringOutcome,
} from "./debt-restructuring-claims.ts";
import type { DebtRestructuringMethod } from "./debt-restructuring-fields.ts";

// FAMA-59 (D1225, S63 rule 31): the words for each claim value and the fixed note, in Chinese and
// English. The page, the demo answer and the Copilot instruction all take their sentences from
// here, chosen only by `result.claims` and the method, so the three surfaces cannot say
// different things. Each amount is said without a sign; the words say debit or credit.

export type ClaimLanguage = "zh" | "en";
/** The amounts a claim quotes, unsigned and already formatted for the language. */
export interface DebtRestructuringClaimFigures {
  readonly creditor: string;
  readonly debtor: string;
}
type Say = (amount: string) => string;
interface Language {
  readonly creditor: Record<DebtRestructuringOutcome, Say>;
  readonly debtor: Record<DebtRestructuringMethod, Record<DebtRestructuringOutcome, Say>>;
  readonly principle: string;
}

const zhDebtor = (against: string, account: string): Record<DebtRestructuringOutcome, Say> => ({
  gain: (amount) => `债务账面价值与${against}的差额 ${amount} 贷记${account}。`,
  loss: (amount) => `债务账面价值与${against}的差额 ${amount} 借记${account}。`,
  none: () => `债务账面价值与${against}的差额为零，不确认损益。`,
});

const zh: Language = {
  creditor: {
    loss: (amount) => `放弃债权的公允价值低于账面价值，差额 ${amount} 借记投资收益。`,
    gain: (amount) => `放弃债权的公允价值高于账面价值，差额 ${amount} 贷记投资收益。`,
    none: () => "放弃债权的公允价值等于账面价值，不确认投资收益。",
  },
  debtor: {
    asset: zhDebtor("存货账面价值", "其他收益—债务重组收益"),
    equity: zhDebtor("股份公允价值", "投资收益"),
  },
  principle:
    "按 CAS 12（2019 年修订），债权人以放弃债权的公允价值加相关税费作为受让资产或投资的成本，公允价值与债权账面价值（余额减坏账准备）的差额进入投资收益；债务人以存货清偿时，债务账面价值与存货账面价值的差额进入其他收益—债务重组收益；债务转为股份时，股份按公允价值确认（面值部分为股本，超出部分为股本溢价），债务账面价值与股份公允价值的差额进入投资收益。双方各自计量，金额并不对称。不含增值税。",
};

const enDebtor = (against: string, account: string): Record<DebtRestructuringOutcome, Say> => ({
  gain: (amount) =>
    `The ${amount} difference between the debt's carrying amount and ${against} is credited to ${account}.`,
  loss: (amount) =>
    `The ${amount} difference between the debt's carrying amount and ${against} is debited to ${account}.`,
  none: () => `The debt's carrying amount equals ${against}; no gain or loss is recognised.`,
});

const en: Language = {
  creditor: {
    loss: (amount) =>
      `The claim's fair value is below its carrying amount; the ${amount} difference is debited to investment income.`,
    gain: (amount) =>
      `The claim's fair value is above its carrying amount; the ${amount} difference is credited to investment income.`,
    none: () =>
      "The claim's fair value equals its carrying amount; no investment income is recognised.",
  },
  debtor: {
    asset: enDebtor("the inventory's carrying amount", "other income (debt restructuring gains)"),
    equity: enDebtor("the shares' fair value", "investment income"),
  },
  principle:
    "CAS 12 (2019): the creditor's cost is the claim's fair value plus fees; the debtor's gain is the debt less the inventory's carrying amount or the shares' fair value. The two sides differ. VAT excluded.",
};

const words = { zh, en } as const;

/** The fixed note, the same on every surface. */
export const debtRestructuringPrinciple = (language: ClaimLanguage) => words[language].principle;

type Shown = Pick<DebtRestructuringFigures, "creditor" | "debtor">;
const unsigned = (amount: string) => (amount.startsWith("-") ? amount.slice(1) : amount);

/** The amounts the claims quote, each passed through `format` (the page groups digits). */
export function debtRestructuringClaimFigures(
  result: Shown,
  format: (value: string) => string = (value) => value,
): DebtRestructuringClaimFigures {
  return {
    creditor: format(unsigned(result.creditor.gain)),
    debtor: format(unsigned(result.debtor.gain)),
  };
}

/** The two sentences in the answer's order: the creditor's claim, then the debtor's. */
export function debtRestructuringClaimText(
  language: ClaimLanguage,
  method: DebtRestructuringMethod,
  claims: DebtRestructuringClaims,
  figures: DebtRestructuringClaimFigures,
) {
  const table = words[language];
  return {
    creditor: table.creditor[claims.creditor](figures.creditor),
    debtor: table.debtor[method][claims.debtor](figures.debtor),
  };
}
