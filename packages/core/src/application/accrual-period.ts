import { businessError, type Company } from "@erp/core/domain";
import type { AccrualControlRepository, PendingAccrualRow } from "./accrual-control.ts";

// FG32-B §4 D1209 ①②: the two places the period flows meet the accruals — closing a month is
// refused while an accrual reversing in it is pending (opening a month: accrual-control.ts).

/** At most this many are listed; the same bound as the contract's `ACCRUAL_PENDING_SHOWN`. */
export const PENDING_ACCRUALS_LISTED = 50;

export interface PendingAccrualCheck {
  readonly pendingAccruals: readonly PendingAccrualRow[];
  readonly pendingAccrualCount: number;
}

/**
 * The months a close settles: the month itself, or in `annual` mode December's whole year, as
 * its close also closes the year's other months. Months closed earlier hold no pending R, as
 * their own close was refused while one did and no accrual can be made to reverse into them.
 */
function monthsClosing(owner: Company, month: string) {
  const yearEnd = owner.closeMode === "annual" && month.endsWith("-12");
  return { from: yearEnd ? `${month.slice(0, 4)}-01` : month, to: month };
}

/** §4 D1209 ①: the pending accruals a close of `month` would strand, at most 50 listed. */
export async function pendingAccrualsOnClose(
  repo: AccrualControlRepository,
  owner: Company,
  month: string,
): Promise<PendingAccrualCheck> {
  const { from, to } = monthsClosing(owner, month);
  const due = await repo.pendingAccrualsDue(owner.code, from, to, PENDING_ACCRUALS_LISTED);
  return { pendingAccruals: due.items, pendingAccrualCount: due.count };
}

/** §4 D1209 ①: no override; the close answers 409 `accrual_pending` and writes nothing. */
export function refuseClosingPendingAccruals(check: PendingAccrualCheck): void {
  if (check.pendingAccrualCount > 0) businessError("accrual", "pending", true);
}
