import type { BankReconciliationContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Figures = Extract<BankReconciliationContext["result"], { status: "value" }>;

/**
 * AUDIT-10 (D1159, FA6-1): reconciling items must be positive, so four totals of exactly "0.00"
 * mean there are none. Read only by the balanced branch below: the book and the bank already
 * agree, so nothing is adjusted, rather than "adjust to X: balanced".
 */
const noReconcilingItems = ({ book, bank }: Figures) =>
  [book.add, book.less, bank.add, bank.less].every((total) => total === "0.00");

/** The adjusted balances and the verdict, quoted as the context's own strings ("62000.00"). */
function figuresSentence(language: DemoLanguage, figures: Figures) {
  const { book, bank, verdict, difference } = figures;
  if (verdict === "balanced" && noReconcilingItems(figures))
    return language === "zh"
      ? `本期没有未达账项，企业日记账与银行对账单余额都是 ${book.adjusted} 元，本就一致，无需调节。`
      : `There are no reconciling items this period: the book and the bank both show ${book.adjusted} yuan, so they already agree and nothing needs adjusting. `;
  if (language === "zh")
    return verdict === "balanced"
      ? `企业日记账与银行对账单调节后都是 ${book.adjusted} 元，已平衡。`
      : `调节后企业一侧 ${book.adjusted} 元、银行一侧 ${bank.adjusted} 元，仍有差额 ${difference} 元，未平衡：请检查记账错误或遗漏的未达账项。`;
  return verdict === "balanced"
    ? `Both sides adjust to ${book.adjusted} yuan: the statement is balanced. `
    : `The book side adjusts to ${book.adjusted} yuan and the bank side to ${bank.adjusted}; still differs by ${difference}, so it is unbalanced: check for recording errors or a missed reconciling item. `;
}

/**
 * FAMA-16 (D935): the demo interpretation of the bank reconciliation statement, quoting the
 * context's own figures. An invalid result has no figures, so only the general explanation is given.
 */
export function demoBankReconciliation({
  result,
}: Pick<BankReconciliationContext, "result">): Script {
  const filled = (language: DemoLanguage) =>
    result.status === "value" ? figuresSentence(language, result) : "";
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${filled("zh")}未达账项是一方已入账、另一方尚未入账的款项；把两边各自没记的账补上后，调节后余额应相等，不等说明有记账错误或漏列的未达账项。`,
      principles:
        "会计原理：银行存款余额调节表只用于核对，不作记账依据；企业一侧的未达账项要等收到银行的收付款凭证后才入账（初级教材口径）。OpenStax 的做法则是对企业一侧的调节项直接补记分录。",
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${filled("en")}Reconciling items are recorded by one side but not yet by the other; once each side adds what it has not recorded, the adjusted balances should agree, and a difference points to an error or a missed item.`,
      principles:
        "Accounting principles: in the Chinese textbook the reconciliation only checks the balances and is not a basis for bookkeeping; the company records its side's items when the bank's vouchers arrive. OpenStax instead journalizes the book-side adjustments directly.",
    },
  };
}
