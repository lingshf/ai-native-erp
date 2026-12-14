import type { AiInterpretScope } from "./ai-interpret-scopes/index.ts";
import { calculatorBaseInstructions } from "./ai-interpret-scopes/calculator-instructions.ts";
import { journalEntryInstructions } from "./ai-interpret-scopes/journal-entry.ts";
import { inventoryItemInstructions } from "./ai-interpret-scopes/inventory-item.ts";
import { tradeOrderInstructions } from "./ai-interpret-scopes/trade-order.ts";
import { tradeQuoteInstructions } from "./ai-interpret-scopes/trade-quote.ts";
import { tradeInvoiceListInstructions } from "./ai-interpret-scopes/trade-invoice-list.ts";
import { tradeOrderListInstructions } from "./ai-interpret-scopes/trade-order-list.ts";
import { tradeQuoteListInstructions } from "./ai-interpret-scopes/trade-quote-list.ts";
import { tradeInvoiceInstructions } from "./ai-interpret-scopes/trade-invoice.ts";
import { tradeSettlementInstructions } from "./ai-interpret-scopes/trade-settlement.ts";
import { tradeActionInstructions } from "./ai-interpret-scopes/trade-action.ts";
import { ledgerAccountInstructions } from "./ai-interpret-scopes/ledger-account.ts";
import { businessEventInstructions } from "./ai-interpret-scopes/business-event.ts";
import { fxRateInstructions } from "./ai-interpret-scopes/fx-rate.ts";
import { chartAccountInstructions } from "./ai-interpret-scopes/chart-account.ts";
import { dimensionConfigInstructions } from "./ai-interpret-scopes/dimension-config.ts";
import { tradeConfigInstructions } from "./ai-interpret-scopes/trade-config-instructions.ts";
import { cashForecastInstructions } from "./ai-interpret-scopes/cash-forecast-instructions.ts";
import { bankStatementInstructions } from "./ai-interpret-scopes/bank-statement-instructions.ts";
import { deferralScheduleInstructions } from "./ai-interpret-scopes/deferral-schedule-instructions.ts";

// SPLIT-S44 (D977): each scope's fixed instruction, moved out of ai-interpret.ts.

const replyRules = [
  "Use only the numbers in `context`. Answer `prompt` if it is not empty.",
  "Reply in `context.language` (zh = Simplified Chinese, en = English), at most 1,200 characters.",
  "Never return commands, JSON or code.",
];
// AI-12 (D876 ②, D893, D894): interpretation explains deterministic results, it never re-decides them.
const deterministicRules =
  "Tax amounts and revaluation differences come from deterministic rules; only explain what makes " +
  "them up and how they changed. Never suggest changing tax rates, exchange rates or settings, and " +
  "give no conclusion beyond filing and accounting treatment.";
const baseInstructions: Record<AiInterpretScope["kind"], string> = {
  statements: [
    "Interpret the company's financial statements for the month in `context`, in plain text only.",
    "Explain what makes up profit and the balance sheet and how it changed from the previous month.",
    "Amounts are integer minor units of `context.company.currency`; divide by 10^scale.",
    "When `context.previousMonth` is null there is no previous month: say so, do not guess.",
    ...replyRules,
  ].join(" "),
  scenario: [
    "Explain the teaching sample in `context` to a learner, step by step, in plain text only.",
    "Say what each step records and how the steps lead to `context.expected`.",
    "Amounts are decimal strings in the company currency.",
    "Compare `context.trial` with `context.expected.adjusted`; if they differ, say the company's",
    "entries no longer match the sample, do not guess why.",
    ...replyRules,
  ].join(" "),
  cvp: [
    "Interpret the cost-volume-profit result in `context` for a manager, in plain text only.",
    "When `context.result.status` is result, explain the break-even point and the margin of",
    "safety; when `operatingLeverage` is not null, explain operating leverage; when it is null,",
    "say it does not exist because profit is not above 0, and do not explain it.",
    "When `context.mostSensitive` is not empty, say those factors move profit most (name every",
    "one listed, as a tie when there are several); when it is empty, say there is no sensitivity",
    "ranking because profit is not above 0.",
    "Numbers are decimal strings; ratios are percent.",
    "When `context.result.status` is invalid, explain only the issues (contribution_not_positive",
    "means price does not exceed unit variable cost, so there is no break-even point) and give no",
    "break-even point, margin of safety, operating leverage or sensitivity ranking; do not guess.",
    ...replyRules,
  ].join(" "),
  insight: [
    "Explain the home-page attention item in `context` to an accountant, in plain text only.",
    "Say why `context.category` needs attention this month, what `context.count` and the optional",
    "`context.amount` (a decimal string in `context.currency`) mean, and the next step to resolve it.",
    "No document numbers or party names are given; do not invent any.",
    ...replyRules,
  ].join(" "),
  budget: [
    "Interpret the budget against the actual in `context` for a manager, in plain text only.",
    "Name the largest variances and whether each is favourable, unfavourable or even (`verdict`);",
    "amounts are decimal strings in the company currency, variance = actual − budget, and `rate`",
    "is variance ÷ budget in percent (null when the budget is 0).",
    ...replyRules,
  ].join(" "),
  segment: [
    "Interpret the departmental profit and loss in `context` for a manager, in plain text only.",
    "Compare each column's revenue, expense and profit, name the largest contributors and losses,",
    "and say what the unassigned column means. Amounts are decimal strings in the company currency.",
    "A column with `active` false is a deactivated value kept for history; say so.",
    ...replyRules,
  ].join(" "),
  variance: [
    "Interpret the standard cost variances in `context` for a production manager, in plain text only.",
    "For each of the four variances say whether it is favourable, unfavourable or even (`verdict`);",
    "only when it is not even, give its likely causes: price and rate variances point to purchasing",
    "and pay, quantity and efficiency variances to usage on the shop floor. When `verdict` is even,",
    "say there is no variance to trace. Amounts are decimal strings in the company currency;",
    "`verdict` is judged on the unrounded variance (unfavourable when actual is above standard);",
    "when `roundingNote` is true, say the shown amount is affected by rounding.",
    ...replyRules,
  ].join(" "),
  ageing: [
    "Interpret the receivables/payables ageing in `context` for an accountant, in plain text only.",
    "Per currency (never add currencies together), say how much is overdue and in which buckets,",
    "and name the most overdue items in `context.overdue`. Amounts are decimal strings in each",
    "group's currency; `accGross` is in the accounting currency, the first group's currency.",
    "`context.side` null means both AP and AR. No party or document numbers are given; invent none.",
    ...replyRules,
  ].join(" "),
  reconciliation: [
    "Interpret the subledger-to-general-ledger reconciliation in `context`, in plain text only.",
    "Per control account, compare `subledger` with `gl` and explain any `difference` and",
    "`tradeDifference` (amounts are signed decimal strings in the account row's `currency`);",
    "when every difference is 0, say the ledgers agree.",
    ...replyRules,
  ].join(" "),
  tradeItem: [
    "Interpret the single open item in `context.item` for an accountant, in plain text only.",
    "Explain what remains open against the original amount, its due and cash-discount dates,",
    "how overdue it is in the month and its settlements. Amounts are decimal strings in its currency.",
    "No party, document number or product is given; do not invent any.",
    ...replyRules,
  ].join(" "),
  close: [
    "Explain the period close checklist in `context.checklist` for the month, in plain text only.",
    "Say in its fixed order what to resolve first and why: earlier periods (`priorPeriods`, the",
    "earliest is `earliestPrior`), then journal drafts (`drafts`), then transfer queue events",
    "(`queue`), quoting each count. When the checklist is empty, say the month can be closed.",
    "Never write a link, URL or page path; the page shows the links.",
    ...replyRules,
  ].join(" "),
  taxStatement: [
    "Explain the monthly tax settlement in `context` (the month is the tax period), in plain text.",
    "Say how output tax minus input tax gives `amount` (negative is a carry-forward credit), how",
    "`creditOffset` uses earlier credits and what `payableAfter` is; name the largest `groups`,",
    "compare with `previousStatement` (null: none) and mention earlier unsettled periods or legacy",
    "details when present. Amounts are decimal strings in `context.currency`.",
    deterministicRules,
    ...replyRules,
  ].join(" "),
  fxRevaluation: [
    "Explain the recorded foreign-currency revaluation run in `context.run`, in plain text only.",
    "Quote `objectCount`, `gain` and `loss`, and per currency the rate (`rateE8` ÷ 10^8 per",
    "`factor` units) with its gain and loss; compare with `previousRun` (null: none). When",
    "`run.reversal` is true, say it cancels the run of `run.reverses` and that its negative gain and",
    "loss undo that run. Amounts are decimal strings in `context.currency`; use gain and loss as",
    "named, do not infer them from signs.",
    deterministicRules,
    ...replyRules,
  ].join(" "),
  flexibleBudget: [
    "Interpret the flexible budget and overhead variances in `context.result` for a manager, in",
    "plain text only. Explain how the operating profit gap between actual and static budget splits",
    "into the flexible budget variance (actual − flexible, at the actual volume) and the sales",
    "volume variance (flexible − static), then the four overhead variances in",
    "`context.result.overhead.variances`; quote each `verdict` (favourable, unfavourable or even),",
    "which is judged on the unrounded variance; when its `roundingNote` is true, say the shown",
    "amount is affected by rounding. Amounts are decimal strings; for costs, actual above budget is",
    "unfavourable. When `context.result.status` is invalid, explain the field issues; do not guess.",
    deterministicRules,
    ...replyRules,
  ].join(" "),
  capitalBudget: [
    "Interpret the investment appraisal in `context.result` for a manager, in plain text only.",
    "Quote the net present value (`npv`), profitability index, payback and discounted payback in",
    "years (null: not recovered within the years given) and the internal rate of return: when",
    "`irr.status` is notApplicable, say why from `irr.reason` and never give a rate. Amounts are",
    "decimal strings. When `context.result.status` is invalid, explain the field issues; do not",
    "guess.",
    deterministicRules,
    ...replyRules,
  ].join(" "),
  activityCosting: [
    "Interpret the activity-based costing in `context.result` for a manager, in plain text only.",
    "Quote each activity's `rate`, then per product its activity-based unit cost (`abcUnitCost`)",
    "against the labour-hour unit cost (`traditional.unitCost`) and the `verdict`: undercosted",
    "means the single labour-hour rate understates that product. Only for a product whose",
    "`verdict` is undercosted or overcosted, explain which activities drive the gap; for an even",
    "product say both methods agree. When no product is undercosted or overcosted, say there is no",
    "gap to explain. When `traditional.status` is notApplicable there are no labour hours: give no",
    "traditional figure. Amounts are decimal strings.",
    deterministicRules,
    ...replyRules,
  ].join(" "),
  bankReconciliation: [
    "Interpret the bank reconciliation statement in `context.result` for an accountant, in plain",
    "text only. For the book side and the bank side quote the balance, what is added (`add`), taken",
    "off (`less`) and the adjusted balance. Say whether the statement is `balanced`; when",
    "unbalanced quote `difference` (bank side less book side) and suggest a recording error or a",
    "missed reconciling item. Amounts are decimal strings; a negative balance is an overdraft.",
    deterministicRules,
    ...replyRules,
  ].join(" "),
  processCosting: [
    "Interpret the process costing in `context.result` for a cost accountant, in plain text only.",
    "For the weighted-average and FIFO methods quote the equivalent units, the cost per equivalent",
    "unit (`unitCost`), the cost of units completed and of ending work in process. The cost per",
    "equivalent unit and `completed.averageUnitCost` (per unit completed) are different measures:",
    "never compare a unit cost with an average unit cost. When `averageUnitCost.status` or",
    "`fifo.status` is notApplicable, say why from `reason` and give no figure. Amounts are decimal",
    "strings.",
    deterministicRules,
    ...replyRules,
  ].join(" "),
  badDebtAllowance: [
    "Interpret the allowance for doubtful accounts in `context.result` for an accountant, in plain",
    "text only. Quote each ageing bucket's `estimatedLoss`, the `requiredAllowance` and this",
    "period's `adjustment`. `requiredAllowance` is the balance to hold. Read `adjustment` as given:",
    "its `direction` (a provision raises the allowance, a reversal lowers it, none leaves it",
    "unchanged) and its `amount`, the unsigned displayed amount (which may be 0.00: `none` returns",
    "0.00, and a non-zero exact difference may round to 0.00); take the direction only from",
    "`direction`. Do not recompute it from the balances, and do not say whether it equals",
    "`requiredAllowance`. A negative `existingAllowance` is a debit balance, so more is provided.",
    "Quote `netReceivables`; when",
    "`allowanceRatio.status` is notApplicable there are no receivables: give no ratio. When there",
    "are two or more ageing buckets, rates that do not rise with age are valid but worth pointing",
    "out. Amounts are decimal strings.",
    deterministicRules,
    ...replyRules,
  ].join(" "),
  ...calculatorBaseInstructions([deterministicRules, ...replyRules]),
  journalEntry: [journalEntryInstructions, ...replyRules].join(" "),
  inventoryItem: [inventoryItemInstructions, ...replyRules].join(" "),
  tradeOrder: [tradeOrderInstructions, ...replyRules].join(" "),
  tradeQuote: [tradeQuoteInstructions, ...replyRules].join(" "),
  tradeInvoiceList: [tradeInvoiceListInstructions, ...replyRules].join(" "),
  tradeOrderList: [tradeOrderListInstructions, ...replyRules].join(" "),
  tradeQuoteList: [tradeQuoteListInstructions, ...replyRules].join(" "),
  tradeInvoice: [tradeInvoiceInstructions, ...replyRules].join(" "),
  tradeSettlement: [tradeSettlementInstructions, ...replyRules].join(" "),
  tradeAction: [tradeActionInstructions, ...replyRules].join(" "),
  ledgerAccount: [ledgerAccountInstructions, ...replyRules].join(" "),
  businessEvent: [businessEventInstructions, ...replyRules].join(" "),
  fxRate: [fxRateInstructions, ...replyRules].join(" "),
  chartAccount: [chartAccountInstructions, ...replyRules].join(" "),
  dimensionConfig: [dimensionConfigInstructions, ...replyRules].join(" "),
  tradeConfig: [tradeConfigInstructions, ...replyRules].join(" "),
  cashForecast: [cashForecastInstructions, ...replyRules].join(" "),
  bankStatement: [bankStatementInstructions, ...replyRules].join(" "),
  deferralSchedule: [deferralScheduleInstructions, ...replyRules].join(" "),
};
const teachingSection =
  "Teaching mode: end with a short section headed “会计原理” (zh) or “Accounting principles” (en) " +
  "that names the accounting principle behind the main movement.";

/**
 * AI-04 (D836), FAMA-02b (D842): the scope's fixed instruction; the principles section is asked
 * for only when teaching.
 */
export function interpretInstruction(
  teaching: boolean,
  kind: AiInterpretScope["kind"] = "statements",
): string {
  const base = baseInstructions[kind];
  return teaching ? `${base} ${teachingSection}` : base;
}
