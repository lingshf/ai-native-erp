import { formatMinor, type ReportRow } from "@erp/core/domain";
import type {
  ActivityGlCheck,
  ProcessGlCheck,
  ProcessPostingFigures,
} from "@erp/core/contracts/costing-posting";
import { hundredths } from "@erp/core/contracts/job-costing";

// GL-COST-04 §1 (D1078): the general ledger check of a process or activity costing preview,
// from the period's `adjusted` balances and the preview lines. Balances are signed minor units,
// debit positive; an account without a balance row counts as zero. Totals are per account, never
// per dimension.

export type GlBalanceRow = Pick<ReportRow, "code" | "opening" | "closing">;
interface GlLine {
  readonly account: string;
  readonly debit: string;
  readonly credit: string;
}

const signed = (minor: bigint) => formatMinor(Number(minor), 2);
const netDebit = (lines: readonly GlLine[], account: string) =>
  lines
    .filter((line) => line.account === account)
    .reduce((sum, line) => sum + hundredths(line.debit) - hundredths(line.credit), 0n);
const balanceOf = (rows: readonly GlBalanceRow[], account: string) => {
  const row = rows.find((candidate) => candidate.code === account);
  return { opening: BigInt(row?.opening ?? 0), closing: BigInt(row?.closing ?? 0) };
};
const checkRow = (ledger: bigint, costing: bigint) => ({
  ledger: signed(ledger),
  costing: signed(costing),
  difference: signed(ledger - costing),
});

/** Work in process at the opening, and after this posting (the month's closing plus its lines). */
export function processGlCheck(
  rows: readonly GlBalanceRow[],
  lines: readonly GlLine[],
  account: string,
  figures: Pick<ProcessPostingFigures, "openingWip" | "postedEndingWip">,
): ProcessGlCheck {
  const { opening, closing } = balanceOf(rows, account);
  return {
    account,
    opening: checkRow(opening, hundredths(figures.openingWip)),
    afterPosting: checkRow(closing + netDebit(lines, account), hundredths(figures.postedEndingWip)),
  };
}

/** Each distinct pool account, in first-occurrence order: its balance, this allocation, the rest. */
export function activityGlCheck(
  rows: readonly GlBalanceRow[],
  lines: readonly GlLine[],
  pools: readonly string[],
): ActivityGlCheck {
  return {
    pools: [...new Set(pools)].map((account) => {
      const { closing } = balanceOf(rows, account);
      const allocated = -netDebit(lines, account);
      return {
        account,
        monthBalance: signed(closing),
        allocated: signed(allocated),
        remaining: signed(closing - allocated),
      };
    }),
  };
}
