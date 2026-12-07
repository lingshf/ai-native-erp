import type { AgeingContext } from "@erp/core/application";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";
import { widestAmount, widestDifference } from "./demo-answer-cases-ledger.ts";
import { longName } from "./demo-answer-widest.ts";

// AI-LEN-01 (D990): the trade, close, tax and fx scopes' cases for the demo answer length guard —
// a representative context and the widest one the readers can build at the registry's row limits
// (ageing 10, reconciliation 50, close 3, fxRevaluation 20).
const max = Number.MAX_SAFE_INTEGER;
const base = { teaching: true, language: "zh", month: "2026-01" } as const;
const rowLimits = { ageing: 10, reconciliation: 50, fxRevaluation: 20 } as const;
const code = (at: number) => String(1_000_000_000 + at);
const currency = (at: number) =>
  `X${String.fromCharCode(65 + Math.floor(at / 26))}${String.fromCharCode(65 + (at % 26))}`;

function ageingCase(name: string, currencies: number, amount: string): AnswerCase {
  const row = (at: number): AgeingContext["currencies"][number] => ({
    currency: currency(at),
    invoiceGross: amount,
    notDue: amount,
    overdue1_30: amount,
    overdue31_60: amount,
    overdue61_90: amount,
    overdue91Plus: amount,
    creditGross: amount,
    advanceGross: amount,
    accGross: amount,
  });
  return {
    name,
    context: {
      ...base,
      scope: "ageing",
      ageingDate: "2026-01-31",
      side: null,
      currencies: Array.from({ length: currencies }, (_, at) => row(at)),
      overdue: [
        {
          currency: "XAA",
          remaining: amount,
          dueDate: "2000-01-01",
          overdueDays: max,
          bucket: "overdue91Plus",
        },
      ],
    },
  };
}

function tradeItemCase(name: string, amount: string, days: number): AnswerCase {
  const amounts = { gross: amount, net: amount, tax: amount };
  return {
    name,
    context: {
      ...base,
      scope: "tradeItem",
      item: {
        kind: "opening",
        side: "AR",
        currency: "CNY",
        documentDate: "2000-01-01",
        dueDate: "2000-01-31",
        discountDate: null,
        original: amounts,
        remaining: amounts,
        bucket: "overdue91Plus",
        overdueDays: days,
        settlementCount: days,
        settledGross: amount,
        lines: null,
      },
    },
  };
}

function reconciliationCase(
  name: string,
  accounts: number,
  amount: string,
  difference: string,
): AnswerCase {
  const row = (at: number) => ({
    code: code(at),
    name: longName(at % 50),
    currency: "CNY",
    subledger: amount,
    tradeGl: amount,
    openingGl: amount,
    otherSource: amount,
    gl: amount,
    tradeDifference: difference,
    difference,
  });
  return {
    name,
    context: {
      ...base,
      scope: "reconciliation",
      cutoff: "2026-01-31",
      accounts: Array.from({ length: accounts }, (_, at) => row(at)),
    },
  };
}

function closeCase(name: string, count: number): AnswerCase {
  return {
    name,
    context: {
      ...base,
      scope: "close",
      status: "open",
      checklist: [
        { key: "priorPeriods", count, earliestPrior: "2025-01" },
        { key: "drafts", count },
        { key: "queue", count },
      ],
    },
  };
}

function taxStatementCase(name: string, amount: string, difference: string): AnswerCase {
  return {
    name,
    context: {
      ...base,
      scope: "taxStatement",
      status: "unsettled",
      currency: "CNY",
      outputTax: amount,
      inputTax: amount,
      amount: difference,
      creditOffset: amount,
      payableAfter: difference,
      groups: [],
      earlierPeriods: { first: [], total: 0 },
      legacy: { count: 0, net: "0.00" },
      position: { payable: amount, creditBatches: max, creditTotal: amount },
      previousStatement: { taxPeriod: "2025-12", amount: difference },
    },
  };
}

function fxRevaluationCase(name: string, currencies: number, rateE8: number): AnswerCase {
  const line = (at: number) => ({
    currency: currency(at),
    lineCount: max,
    rateE8,
    factor: 10000,
    validFrom: "2026-01-01",
    version: max,
    gain: widestAmount,
    loss: widestAmount,
  });
  return {
    name,
    context: {
      ...base,
      scope: "fxRevaluation",
      currency: "CNY",
      run: {
        scope: "items",
        revaluationDate: "2026-01-31",
        accountingDate: "2026-02-01",
        reversal: true,
        reverses: "2025-12-31",
        reversed: false,
      },
      objectCount: max,
      gain: widestAmount,
      loss: widestAmount,
      currencies: Array.from({ length: currencies }, (_, at) => line(at)),
      previousRun: { revaluationDate: "2025-12-31", gain: widestAmount, loss: widestAmount },
    },
  };
}

export const tradeAnswerCases: readonly AnswerCase[] = [
  ageingCase("ageing", 2, "1130.00"),
  ageingCase("ageing widest", rowLimits.ageing, widestAmount),
  tradeItemCase("tradeItem", "1130.00", 45),
  tradeItemCase("tradeItem widest", widestAmount, max),
  reconciliationCase("reconciliation", 2, "1130.00", "-30.00"),
  reconciliationCase(
    "reconciliation widest",
    rowLimits.reconciliation,
    widestAmount,
    widestDifference,
  ),
  closeCase("close", 1),
  closeCase("close widest", max),
  taxStatementCase("taxStatement", "1300.00", "-200.00"),
  taxStatementCase("taxStatement widest", widestAmount, widestDifference),
  fxRevaluationCase("fxRevaluation", 2, 720_000_000),
  fxRevaluationCase("fxRevaluation widest", rowLimits.fxRevaluation, max),
];
