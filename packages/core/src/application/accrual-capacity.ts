import type { AccrualControlRepository } from "./accrual-control.ts";
import type { JournalRepository } from "./journals.ts";

// FG32-B §4 (D1210): the company's cumulative turnover (`journal_seals`) is the capacity every
// R and V will use, so each pending accrual keeps its amount reserved until it settles. The
// reserve is derived from the accrual tables, never stored, so settling releases it at once.

const MAX = Number.MAX_SAFE_INTEGER;

/** §4: `need` more debits fit beside turnover T and the reserve still held for other accruals. */
export const turnoverFits = (turnover: number, reserve: number, need: number) =>
  BigInt(turnover) + BigInt(reserve) + BigInt(need) <= BigInt(MAX);

/**
 * §4 D1210 ②: the turnover every other posting is checked against — T plus every pending
 * accrual's reserve, less the one whose A `excludedEntryId` is (an R or V spends its own).
 */
export async function reservedTurnover(
  repo: AccrualControlRepository & Pick<JournalRepository, "journalTurnover">,
  company: string,
  excludedEntryId: string | null,
): Promise<number> {
  const turnover = await repo.journalTurnover(company);
  return turnover + (await repo.accrualReserve(company, excludedEntryId));
}
