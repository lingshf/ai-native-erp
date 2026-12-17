// SPLIT-S44 (D977): the English interpret panel wording, moved out of interpret-labels.ts.
import { calculatorInterpretLabels } from "./interpret-labels-calculators.ts";
import { journalEntryInterpretLabels } from "./interpret-labels-journal-entry.ts";
import { inventoryItemInterpretLabels } from "./interpret-labels-inventory-item.ts";
import { tradeOrderInterpretLabels } from "./interpret-labels-trade-order.ts";
import { tradeQuoteInterpretLabels } from "./interpret-labels-trade-quote.ts";
import { tradeInvoiceListInterpretLabels } from "./interpret-labels-trade-invoice-list.ts";
import { tradeOrderListInterpretLabels } from "./interpret-labels-trade-order-list.ts";
import { tradeQuoteListInterpretLabels } from "./interpret-labels-trade-quote-list.ts";
import { tradeInvoiceInterpretLabels } from "./interpret-labels-trade-invoice.ts";

export const interpretLabelsEn = {
  title: "✦ AI interpretation",
  collapse: "Collapse",
  empty:
    "Choose “Interpret” and AI explains this page's figures in words; you can add a question first.",
  question: "Follow-up question (optional, up to 500 characters)",
  send: "Interpret",
  demoSend: "Run demo interpretation",
  cancel: "Cancel",
  answer: "Interpretation",
  boundary: "Text only; it never changes any data. AI can be wrong.",
  invalid: "This page cannot be interpreted:",
  invalidInputs:
    "Some inputs on this page are invalid or incomplete, so nothing was sent to the AI. Correct the inputs on the page, then try again.",
  issues: {
    scope_too_large: "the data exceeds the interpretation limit",
    not_found: "the record was not found",
  } as Record<string, string>,
  demoScope: "Demo AI makes no network calls; data stays on this machine and answers are scripted.",
  scopes: {
    statements: {
      summary:
        "Data sent to AI: this page's report-group totals, profit and cash flow class totals",
      detail:
        "Your question (verbatim, up to 500 characters), the teaching-mode flag and the interface language; company code, name, currency and amount scale; the selected month and the month before; the trial stage; each report group's opening, activity and closing totals (up to 30 groups); profit for this month and the month before; the operating, investing and financing cash inflow and outflow totals and the number of unclassified vouchers; the indirect method's net income, adjustments, working capital change per report group, and both methods' operating cash flow and their difference. It includes financial ratios: the 11 ratios and the DuPont analysis calculated from these totals (not at the post-closing stage). No account detail, journals or parties are sent.",
    },
    scenario: {
      summary:
        "Data sent to AI: this sample's step descriptions, hand-calculated figures and this company's trial totals",
      detail:
        "Your question (verbatim, up to 500 characters), the teaching-mode flag and the interface language; the sample id and month; the sample's own description of each step (up to 30 steps; none for a calculator sample); the sample's hand-calculated figures (up to 20, such as trial totals, gross profit, break-even volume or variances); for a ledger sample, this sandbox company's adjusted trial debit and credit totals for that month. No account detail, other companies' data or parties are sent.",
    },
    cvp: {
      summary: "Sent to AI: this page's five inputs and their result",
      detail:
        "Your question (up to 500 characters), the teaching flag and language; price, unit variable cost, fixed costs, target profit, actual volume and the figures calculated from them. No company, invoice, product or account detail.",
    },
    insight: {
      summary: "Sent to AI: this item's category, month, count and amount",
      detail: "Your question, the teaching flag and language. No document numbers or party names.",
    },
    budget: {
      summary: "Sent to AI: the saved budget and this month's actual",
      detail:
        "Your question (up to 500 characters), the teaching flag and language; each account's code, name, saved budget, actual, variance and favourable / unfavourable (up to 200 rows). No unsaved edits, journals or parties.",
    },
    segment: {
      summary: "Sent to AI: each value's and unassigned revenue, expense and profit this month",
      detail:
        "Your question, the teaching flag and language; dimension and value codes, names and whether deactivated. No accounts, journals or parties.",
    },
    variance: {
      summary:
        "Sent to AI: output, the standard cost card, actual usage and prices and the four variances",
      detail:
        "Your question (up to 500 characters), the teaching flag and language; units produced, standard quantity and price, standard hours and rate, actual quantity and price, actual hours and rate, and the four variances calculated from them with favourable / unfavourable. No accounts, company name or journals.",
    },
    ageing: {
      summary:
        "Sent to AI: ageing totals for the whole side and the 10 most overdue items (ignores the party filter)",
      detail:
        "Your question, the teaching flag and language; month, ageing date and side; ageing totals per currency (up to 10); overdue items' currency, open amount, due date, days overdue and ageing bucket. No parties or document numbers.",
    },
    reconciliation: {
      summary: "Sent to AI: each control account's subledger, ledger and difference at the cutoff",
      detail:
        "Your question, the teaching flag and language; month and cutoff; the accounting currency; each control account's code, name and seven amounts (up to 50). No journals or parties.",
    },
    tradeItem: {
      summary: "Sent to AI: this open item's kind, dates, amounts, ageing and settled total",
      detail:
        "Your question, the teaching flag and language; kind, side, currency, dates, original and open amounts, ageing, settlement count and settled total; invoice line count and tax codes. No parties, document numbers or product names.",
    },
    close: {
      summary: "Sent to AI: this month's period status and close checklist counts",
      detail:
        "Your question, the teaching flag and language; month and period status; the earlier-period, draft and queue counts and the earliest open earlier period. No links, journals or queue contents.",
    },
    taxStatement: {
      summary:
        "Sent to AI: the tax period's output, input, amount due, credit offset and account totals",
      detail:
        "Your question, the teaching flag and language; tax period and status; the accounting currency with output tax, input tax, the period amount, credit offset and payable after settlement; each account's code, name, net and detail count (up to 50); earlier unsettled periods (first 12 and the total); legacy detail count and net; the current payable, credit batches and credit total; the previous statement's period and amount. No fingerprint, journal lines, dimensions, events, invoices or parties.",
    },
    fxRevaluation: {
      summary: "Sent to AI: this revaluation run's object count, gain, loss and currency rates",
      detail:
        "Your question, the teaching flag and language; scope, revaluation date, accounting date, whether it is a reversal and of which date, whether it was reversed; object count, gain and loss; per currency (up to 20) the line count, rate, version, gain and loss; the previous original run of the same scope with its date, gain and loss. No objects, open items, parties or journals.",
    },
    flexibleBudget: {
      summary:
        "Sent to AI: this page's 14 inputs and both variance tables, recomputed on the server",
      detail:
        "Your question, the teaching flag and language; the 14 inputs (volumes, prices, unit standards and hours, the overhead rate, the fixed budget and the actual amounts); the flexible budget table and the overhead variance table, recomputed on the server with the page's own function. No company name, accounts, journals or parties.",
    },
    capitalBudget: {
      summary:
        "Sent to AI: this page's investment, discount rate and yearly cash flows, with the five measures and the yearly table recomputed on the server",
      detail:
        "Your question, the teaching flag and language; the initial investment, the discount rate and the year-end net cash flows of 1–30 years; the payback and discounted payback, net present value, profitability index, internal rate of return and the yearly table, recomputed on the server with the page's own function. No company name, accounts, journals or parties.",
    },
    activityCosting: {
      summary:
        "Sent to AI: this page's products and activities, with the rates and both methods' unit costs recomputed on the server",
      detail:
        "Your question, the teaching flag and language; each product's units, unit direct cost and labor hours, each activity's cost, driver and driver quantities; the rates and both methods' unit costs, recomputed on the server with the page's own function. No company name, accounts, journals or parties.",
    },
    bankReconciliation: {
      summary:
        "Sent to AI: this page's two balances and reconciling items, with the statement recomputed on the server",
      detail:
        "Your question, the teaching flag and language; the book and bank statement balances, each reconciling item's memo and amount; the adjusted balances, verdict and difference, recomputed on the server with the page's own function. No company name, accounts, journals or parties.",
    },
    processCosting: {
      summary:
        "Sent to AI: this page's nine units, completion and cost inputs, with both methods' comparison recomputed on the server",
      detail:
        "Your question, the teaching flag and language; the nine inputs — opening work in process, units started and completed, their completion and costs; the equivalent units, both unit costs, the cost of units completed and of ending work in process and the difference between the methods, recomputed on the server with the page's own function. No company name, accounts, journals or parties.",
    },
    badDebtAllowance: {
      summary:
        "Sent to AI: this page's ageing buckets and balance before adjustment, with the allowance and this period's adjustment recomputed on the server",
      detail:
        "Your question, the teaching flag and language; each bucket's name, receivable balance and loss rate, and the allowance before adjustment; each bucket's estimated loss, the required allowance, this period's provision or reversal, net receivables and the ratio, recomputed on the server with the page's own function. No company name, accounts, journals, parties or ageing report.",
    },
    ...calculatorInterpretLabels.en,
    journalEntry: journalEntryInterpretLabels.en,
    inventoryItem: inventoryItemInterpretLabels.en,
    tradeOrder: tradeOrderInterpretLabels.en,
    tradeQuote: tradeQuoteInterpretLabels.en,
    tradeInvoiceList: tradeInvoiceListInterpretLabels.en,
    tradeOrderList: tradeOrderListInterpretLabels.en,
    tradeQuoteList: tradeQuoteListInterpretLabels.en,
    tradeInvoice: tradeInvoiceInterpretLabels.en,
  },
} as const;
