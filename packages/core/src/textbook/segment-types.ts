// FAMA-06 (D862): the departmental P&L sample shape. Decimal strings, two decimals.
import type {
  TextbookAccount,
  TextbookCompany,
  TextbookReference,
  TextbookSourceKind,
} from "./types.ts";

/** A line whose `value` is the department, or null for none (未分配). */
export interface SegmentLine {
  readonly account: string;
  readonly debit: string;
  readonly credit: string;
  readonly value: string | null;
}
export interface SegmentStep {
  readonly id: string;
  readonly date: string;
  readonly description: string;
  readonly lines: readonly SegmentLine[];
}
export interface SegmentAmounts {
  readonly revenue: string;
  readonly expense: string;
  readonly profit: string;
}
/** Columns by value code in code order, the unassigned column and the income-statement total. */
export interface SegmentReport {
  readonly columns: Readonly<Record<string, SegmentAmounts>>;
  readonly unassigned: SegmentAmounts;
  readonly total: SegmentAmounts;
}
export interface SegmentScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  readonly company: TextbookCompany;
  readonly accounts: readonly TextbookAccount[];
  readonly dimension: {
    readonly code: string;
    readonly name: string;
    readonly values: readonly { readonly code: string; readonly name: string }[];
    /** Accounts on which the dimension is optional. */
    readonly accounts: readonly string[];
  };
  readonly steps: readonly SegmentStep[];
  readonly allocation: {
    readonly account: string;
    readonly source: string;
    readonly targets: readonly { readonly value: string; readonly driver: string }[];
    /** The candidate's lines: debit each target, credit the source. */
    readonly lines: readonly SegmentLine[];
  };
  /** The rounding example: `amount` split by equal drivers into `shares`. */
  readonly rounding: { readonly amount: string; readonly shares: readonly string[] };
  readonly expected: { readonly before: SegmentReport; readonly after: SegmentReport };
}
