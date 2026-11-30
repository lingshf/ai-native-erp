import { checkedMinor } from "./index.ts";
import { type TaxAmountOverflow, type TaxPosition, withinRange } from "./tax-settlement.ts";

// Tax reconciliation (tax design §6, D719). Pure: callers pass totals read from the ledger.

/** Exact sum of minor amounts, checked back into the safe integer range. */
const signedTotal = (...values: readonly number[]) =>
  checkedMinor(
    values.reduce((sum, value) => sum + BigInt(value), 0n),
    0,
  );

interface AccountBalances {
  readonly account: string;
  readonly glMinor: number;
  readonly otherMinor: number;
}

/** An input or output tax account, debit positive (§6). */
export interface TaxAccountBalances extends AccountBalances {
  readonly unclaimedMinor: number;
}

/** A settlement account, credit positive, with totals of the events fixed to it (§6). */
export interface SettlementAccountBalances extends AccountBalances {
  readonly statementsMinor: number;
  readonly paymentsMinor: number;
}

export interface TaxReconcileInput {
  readonly taxAccounts: readonly TaxAccountBalances[];
  readonly settlementAccounts: readonly SettlementAccountBalances[];
  /** Current position and the effective statement and payment totals after the settings boundary. */
  readonly position: {
    readonly current: Pick<TaxPosition, "payableMinor" | "credits">;
    readonly statementsMinor: number;
    readonly paymentsMinor: number;
  };
}

export interface TaxReconciliation {
  readonly ok: true;
  readonly accounts: readonly { readonly account: string; readonly differenceMinor: number }[];
  readonly positionDifferenceMinor: number;
  readonly positionHolds: boolean;
  readonly balanced: boolean;
}

export type TaxReconciliationResult = TaxReconciliation | TaxAmountOverflow;

const taxAccountDifference = (row: TaxAccountBalances) => ({
  account: row.account,
  differenceMinor: signedTotal(row.glMinor, -row.unclaimedMinor, -row.otherMinor),
});

const settlementAccountDifference = (row: SettlementAccountBalances) => ({
  account: row.account,
  differenceMinor: signedTotal(
    row.glMinor,
    -row.statementsMinor,
    row.paymentsMinor,
    -row.otherMinor,
  ),
});

/** (payable − carried-forward credits) − (statements − payments). */
function positionDifference({ current, ...events }: TaxReconcileInput["position"]) {
  const credits = current.credits.map((batch) => -batch.remainingMinor);
  return signedTotal(
    current.payableMinor,
    ...credits,
    -events.statementsMinor,
    events.paymentsMinor,
  );
}

/** Every difference is 0 when the ledger agrees with the settlements (§6, D719). */
export function reconcileTax(input: TaxReconcileInput): TaxReconciliationResult {
  return withinRange(() => reconciliation(input));
}

function reconciliation(input: TaxReconcileInput): TaxReconciliation {
  const accounts = [
    ...input.taxAccounts.map(taxAccountDifference),
    ...input.settlementAccounts.map(settlementAccountDifference),
  ];
  const positionDifferenceMinor = positionDifference(input.position);
  const positionHolds = positionDifferenceMinor === 0;
  const balanced = positionHolds && accounts.every((row) => row.differenceMinor === 0);
  return { ok: true, accounts, positionDifferenceMinor, positionHolds, balanced };
}
