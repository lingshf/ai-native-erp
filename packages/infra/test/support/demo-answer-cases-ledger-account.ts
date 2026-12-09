import type { LedgerAccountContext } from "@erp/core/application";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// AI-25 (D1088, D990): `ledgerAccount` demo contexts — a textbook sample, an empty snapshot and the
// widest context the reader can build (longest name, 3 rows, largest amounts, filter on).
const row = (date: string, debit: string, credit: string, balance: string) => ({
  date,
  debit,
  credit,
  balance,
});

const sample: LedgerAccountContext = {
  scope: "ledgerAccount",
  teaching: true,
  language: "zh",
  account: { code: "1000", name: "现金", category: "ASSET" },
  month: "2026-01",
  stage: "adjusted",
  currency: "CNY",
  opening: "0.00",
  debit: "1000.00",
  credit: "400.00",
  closing: "600.00",
  total: 5,
  filtered: false,
  excerpt: [
    row("2026-01-02", "1000.00", "0.00", "1000.00"),
    row("2026-01-05", "0.00", "300.00", "700.00"),
    row("2026-01-09", "0.00", "100.00", "600.00"),
  ],
};

const empty: LedgerAccountContext = {
  ...sample,
  opening: "250.00",
  debit: "0.00",
  credit: "0.00",
  closing: "250.00",
  total: 0,
  excerpt: [],
};

const huge = "-90071992547409.91";
const widest: LedgerAccountContext = {
  ...sample,
  account: { code: "9999", name: "长".repeat(100), category: "LIABILITY" },
  stage: "postClosing",
  opening: huge,
  debit: "90071992547409.91",
  credit: "90071992547409.91",
  closing: huge,
  total: 999_999_999,
  filtered: true,
  excerpt: [0, 1, 2].map(() => row("2026-12-31", "90071992547409.91", "90071992547409.91", huge)),
};

export const ledgerAccountContexts = { sample, empty, widest };

export const ledgerAccountAnswerCases: readonly AnswerCase[] = Object.entries(
  ledgerAccountContexts,
).map(([name, context]) => ({ name: `AI-25 ${name}`, context }));
