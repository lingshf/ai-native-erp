// FAMA-16 (D935): the bank reconciliation page's text, downloaded with its lazy chunk. The entry
// adds only the navigation label `shell.bankReconciliation`.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";

export const bankReconciliationEn = {
  "bankReconciliation.title": "Bank reconciliation",
  "bankReconciliation.description":
    "Reconcile the company's cash at bank book with the bank statement by their reconciling items.",
  "bankReconciliation.noJournal":
    "This page only calculates; it reads nothing from the books and creates no journal.",
  "bankReconciliation.intro":
    "Add each side's unrecorded items; the adjusted balances should agree",
  "bankReconciliation.teachingTitle": "Teaching note",
  "bankReconciliation.teaching":
    "Adjusted book balance = book balance + bank credits not yet recorded − bank debits not yet recorded. Adjusted bank balance = statement balance + deposits in transit − outstanding checks and payments.",
  "bankReconciliation.principlesTitle": "Accounting principles",
  "bankReconciliation.principlesChuji":
    "Chinese intermediate practice: the reconciliation is only a check and is not a basis for bookkeeping; the company records its side's items only once the bank's documents arrive.",
  "bankReconciliation.principlesOpenStax":
    "OpenStax: journalize the book-side items (collections, interest, fees) right away. This page creates no journal either way.",
  "bankReconciliation.inputs": "Inputs",
  "bankReconciliation.sample": "Load teaching sample FA-6",
  "bankReconciliation.bookBalance": "Cash at bank per books",
  "bankReconciliation.bankBalance": "Balance per bank statement",
  "bankReconciliation.balancesNote": "A balance may be negative (an overdraft).",
  "bankReconciliation.table.bankCreditsNotBooked": "Bank credits not yet recorded by the company",
  "bankReconciliation.table.bankDebitsNotBooked": "Bank debits not yet recorded by the company",
  "bankReconciliation.table.depositsInTransit": "Deposits in transit",
  "bankReconciliation.table.outstandingPayments": "Outstanding checks and payments",
  "bankReconciliation.adjusts.bankCreditsNotBooked": "add on the book side",
  "bankReconciliation.adjusts.bankDebitsNotBooked": "less on the book side",
  "bankReconciliation.adjusts.depositsInTransit": "add on the bank side",
  "bankReconciliation.adjusts.outstandingPayments": "less on the bank side",
  "bankReconciliation.tableCaption": "{table} ({adjusts})",
  "bankReconciliation.memo": "Memo",
  "bankReconciliation.amount": "Amount",
  "bankReconciliation.actions": "Actions",
  "bankReconciliation.itemN": "item {row}",
  "bankReconciliation.fieldOf": "{table}, {row}: {field}",
  "bankReconciliation.none": "No items.",
  "bankReconciliation.addItem": "Add a row",
  "bankReconciliation.addTo": "Add a row to {table}",
  "bankReconciliation.remove": "Remove",
  "bankReconciliation.removeItem": "Remove {row} of {table}",
  "bankReconciliation.maxRows": "At most 10 rows per table.",
  "bankReconciliation.issue.invalid_memo":
    "Enter a memo of 1 to 40 characters that is not only spaces.",
  "bankReconciliation.issue.invalid_decimal": "Enter a number with up to 2 decimals.",
  "bankReconciliation.issue.too_large": "Too large (at most 1,000,000,000,000 either way).",
  "bankReconciliation.issue.not_positive": "Must be greater than 0.",
  "bankReconciliation.issue.items_out_of_range": "Enter at most 10 items in this table.",
  "bankReconciliation.incomplete":
    "Fill in both balances and every item; the statement appears as soon as they are valid.",
  "bankReconciliation.results": "Reconciliation statement",
  "bankReconciliation.bookSide": "Company cash at bank book",
  "bankReconciliation.bankSide": "Bank statement",
  "bankReconciliation.row.bookBalance": "Balance per books",
  "bankReconciliation.row.bankBalance": "Balance per bank statement",
  "bankReconciliation.row.add": "Add: {table}",
  "bankReconciliation.row.less": "Less: {table}",
  "bankReconciliation.row.adjusted": "Adjusted balance",
  "bankReconciliation.verdict.balanced": "Balanced",
  "bankReconciliation.verdict.unbalanced":
    "Still differs by {difference}: check for recording errors or a missed reconciling item",
  "bankReconciliation.explain": "Ask AI to interpret this reconciliation",
  "bankReconciliation.explainBlocked": "Correct the inputs to ask AI.",
} as const;

export const bankReconciliationZh = {
  "bankReconciliation.title": "银行存款余额调节表",
  "bankReconciliation.description": "按未达账项核对企业银行存款日记账与银行对账单。",
  "bankReconciliation.noJournal": "本页只计算，不读公司账簿，也不生成凭证。",
  "bankReconciliation.intro": "把两边各自没记的账补上，调节后余额应相等",
  "bankReconciliation.teachingTitle": "教学提示",
  "bankReconciliation.teaching":
    "调节后企业余额 = 日记账余额 + 银行已收企业未收 − 银行已付企业未付；调节后银行余额 = 对账单余额 + 企业已收银行未收 − 企业已付银行未付。",
  "bankReconciliation.principlesTitle": "会计原理",
  "bankReconciliation.principlesChuji":
    "初级教材口径：调节表只用于核对，不能作为记账依据；企业一侧的未达账项，要等收到银行的收付款凭证后才入账。",
  "bankReconciliation.principlesOpenStax":
    "OpenStax 的做法：对企业一侧的调节项（银行代收、利息、手续费等）直接补记分录。两种做法本页都不生成凭证。",
  "bankReconciliation.inputs": "输入",
  "bankReconciliation.sample": "载入教学样例 FA-6",
  "bankReconciliation.bookBalance": "企业银行存款日记账余额",
  "bankReconciliation.bankBalance": "银行对账单余额",
  "bankReconciliation.balancesNote": "余额可为负数（表示透支）。",
  "bankReconciliation.table.bankCreditsNotBooked": "银行已收、企业未收",
  "bankReconciliation.table.bankDebitsNotBooked": "银行已付、企业未付",
  "bankReconciliation.table.depositsInTransit": "企业已收、银行未收",
  "bankReconciliation.table.outstandingPayments": "企业已付、银行未付",
  "bankReconciliation.adjusts.bankCreditsNotBooked": "企业一侧加",
  "bankReconciliation.adjusts.bankDebitsNotBooked": "企业一侧减",
  "bankReconciliation.adjusts.depositsInTransit": "银行一侧加",
  "bankReconciliation.adjusts.outstandingPayments": "银行一侧减",
  "bankReconciliation.tableCaption": "{table}（{adjusts}）",
  "bankReconciliation.memo": "摘要",
  "bankReconciliation.amount": "金额",
  "bankReconciliation.actions": "操作",
  "bankReconciliation.itemN": "第 {row} 笔",
  "bankReconciliation.fieldOf": "{table} {row}：{field}",
  "bankReconciliation.none": "暂无未达账项。",
  "bankReconciliation.addItem": "加一行",
  "bankReconciliation.addTo": "{table}：加一行",
  "bankReconciliation.remove": "删除",
  "bankReconciliation.removeItem": "删除{table}{row}",
  "bankReconciliation.maxRows": "每张表最多 10 行。",
  "bankReconciliation.issue.invalid_memo": "摘要填 1–40 个字，不能全是空格。",
  "bankReconciliation.issue.invalid_decimal": "请输入最多 2 位小数的数字。",
  "bankReconciliation.issue.too_large": "超出上限（绝对值不超过 1,000,000,000,000）。",
  "bankReconciliation.issue.not_positive": "必须大于 0。",
  "bankReconciliation.issue.items_out_of_range": "这张表最多 10 行。",
  "bankReconciliation.incomplete": "填好两个余额和每一笔未达账项，调节表随即显示。",
  "bankReconciliation.results": "调节结果",
  "bankReconciliation.bookSide": "企业银行存款日记账",
  "bankReconciliation.bankSide": "银行对账单",
  "bankReconciliation.row.bookBalance": "日记账余额",
  "bankReconciliation.row.bankBalance": "对账单余额",
  "bankReconciliation.row.add": "加：{table}",
  "bankReconciliation.row.less": "减：{table}",
  "bankReconciliation.row.adjusted": "调节后余额",
  "bankReconciliation.verdict.balanced": "已平衡",
  "bankReconciliation.verdict.unbalanced": "仍有差额 {difference}，请检查记账错误或遗漏的未达账项",
  "bankReconciliation.explain": "让 AI 解读这张调节表",
  "bankReconciliation.explainBlocked": "改正输入后才能让 AI 解读。",
} as const satisfies Record<keyof typeof bankReconciliationEn, string>;

export type BankReconciliationKey = keyof typeof bankReconciliationEn;
export type BankReconciliationText = PageText<BankReconciliationKey>;

/** The page's text function: its own keys, else the shared label. */
export const bankReconciliationText = (language: Language): BankReconciliationText =>
  pageText({ zh: bankReconciliationZh, en: bankReconciliationEn }, language);
