import type { FxStatementTranslationClaims } from "./fx-statement-translation-claims.ts";

// FAMA-63 (D1251 ④, S63 rule 31): the words for each claim value, the net profit's wording, the
// closing balance and the fixed principle, in Chinese and English. The page, the demo answer and
// the Copilot instruction take their sentences from here, chosen only by `result.claims` (and the
// typed net profit's sign), so the three surfaces cannot say different things. The difference is
// said without a sign; the words say debit or credit.

export type ClaimLanguage = "zh" | "en";
/** The typed net profit's sign: a profit, a loss or zero (D990's second dimension). */
export type FxStatementTranslationProfitSign = "profit" | "loss" | "zero";
type Say = (amount: string) => string;
interface Language {
  readonly difference: Record<"gain" | "loss", Say>;
  readonly noDifference: string;
  readonly closing: Say;
  readonly netProfit: Record<Exclude<FxStatementTranslationProfitSign, "zero">, Say>;
  readonly zeroNetProfit: string;
  readonly principle: string;
}

const zh: Language = {
  difference: {
    gain: (amount) => `本年外币报表折算差额 ${amount}，贷记其他综合收益。`,
    loss: (amount) => `本年外币报表折算差额 ${amount}，借记其他综合收益。`,
  },
  noDifference: "本年外币报表折算差额为 0。",
  closing: (amount) => `期末其他综合收益（外币报表折算差额）${amount}，资产负债表平衡。`,
  netProfit: {
    profit: (amount) => `本年净利润 ${amount}`,
    loss: (amount) => `本年净亏损 ${amount}`,
  },
  zeroNetProfit: "本年净利润为 0",
  principle:
    "按 CAS 19 第十二条，资产、负债按资产负债表日的即期汇率（期末汇率）折算；所有者权益项目除未分配利润外，按发生时的即期汇率（历史汇率）折算；收入、费用按交易发生日的即期汇率或近似汇率（本页用平均汇率）折算；期末未分配利润 = 期初未分配利润 + 折算后的净利润。每行先舍入到分，折算后资产负债表的差额是倒挤数，即外币报表折算差额，在所有者权益的其他综合收益项目下列示。",
};

const en: Language = {
  difference: {
    gain: (amount) =>
      `This year's translation difference is ${amount}, credited to other comprehensive income.`,
    loss: (amount) =>
      `This year's translation difference is ${amount}, debited to other comprehensive income.`,
  },
  noDifference: "There is no translation difference this year.",
  closing: (amount) =>
    `The closing translation difference in other comprehensive income is ${amount}; the statement balances.`,
  netProfit: {
    profit: (amount) => `net profit ${amount}`,
    loss: (amount) => `net loss ${amount}`,
  },
  zeroNetProfit: "net profit 0",
  principle:
    "CAS 19 article 12: assets and liabilities at the closing rate; equity items other than retained earnings at historical rates; income and expenses at transaction-date rates or an approximation (here the average rate). Closing retained earnings = opening + translated net profit. Each line is rounded to the cent; the balancing figure is the translation difference, shown in other comprehensive income.",
};

const words = { zh, en } as const;

/** The fixed principle, the same on every surface. */
export const fxStatementTranslationPrinciple = (language: ClaimLanguage) =>
  words[language].principle;

const unsigned = (amount: string) => (amount.startsWith("-") ? amount.slice(1) : amount);

/** A typed or translated amount's sign, read from its decimal text. */
export function fxStatementTranslationProfitSign(amount: string): FxStatementTranslationProfitSign {
  if (/^-?0*(?:\.0*)?$/u.test(amount.trim())) return "zero";
  return amount.trim().startsWith("-") ? "loss" : "profit";
}

/** "net profit X", "net loss X" (unsigned) or "net profit 0", by the typed net profit's sign. */
export function fxStatementTranslationNetProfitText(language: ClaimLanguage, amount: string) {
  const table = words[language];
  const sign = fxStatementTranslationProfitSign(amount);
  return sign === "zero" ? table.zeroNetProfit : table.netProfit[sign](unsigned(amount));
}

/** The claim sentence for `result.claims`: the difference without a sign, or that it is 0. */
export function fxStatementTranslationClaimText(
  language: ClaimLanguage,
  claims: FxStatementTranslationClaims,
  difference: string,
) {
  const table = words[language];
  return claims.differenceSign === "none"
    ? table.noDifference
    : table.difference[claims.differenceSign](unsigned(difference));
}

/** The closing balance sentence, signed, with the fact that the statement balances. */
export const fxStatementTranslationClosingText = (language: ClaimLanguage, closing: string) =>
  words[language].closing(closing);
