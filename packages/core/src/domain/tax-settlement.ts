import { mapSignature, ordered } from "./dimension-map.ts";
import type { DimensionMap } from "./dimensions.ts";
import { checkedMinor, DomainError } from "./index.ts";

// Monthly tax settlement plan and position (tax design §4 R6, R7, R9). Pure: no clock, no storage.
// Amounts are summed as bigint and returned through `checkedMinor`; business outcomes are results.

export const TAX_SETTLEMENT_TOO_LARGE = "TAX_SETTLEMENT_TOO_LARGE";
export const TAX_PAYMENT_EXCEEDS = "TAX_PAYMENT_EXCEEDS";
export const TAX_AMOUNT_OVERFLOW = "TAX_AMOUNT_OVERFLOW";
export const TAX_SETTLEMENT_MAX_LINES = 500;

interface AccountLine {
  readonly account: string;
  readonly dimensions: DimensionMap;
}

/** A journal line on an input (asset) or output (liability) tax account; net = debit − credit. */
export interface TaxDetail extends AccountLine {
  readonly entryId: string;
  readonly lineNo: number;
  readonly accountType: "ASSET" | "LIABILITY";
  readonly netMinor: number;
}

export type TaxGroupDetail = Pick<TaxDetail, "entryId" | "lineNo" | "netMinor">;

/** An (account, dimensions) group, net = debit − credit; a zero group has no line but claims its details. */
export interface TaxSettlementGroup extends AccountLine {
  readonly groupNo: number;
  readonly netMinor: number;
  readonly journalLineNo: number | null;
  readonly details: readonly TaxGroupDetail[];
}

export interface TaxSettlementLine extends AccountLine {
  readonly lineNo: number;
  readonly debitMinor: number;
  readonly creditMinor: number;
}

/** Input net debit, output net credit, amount = output − input (R7); no lines when every group is 0 (R6). */
export interface TaxSettlementPlan {
  readonly ok: true;
  readonly groups: readonly TaxSettlementGroup[];
  readonly lines: readonly TaxSettlementLine[];
  readonly inputMinor: number;
  readonly outputMinor: number;
  readonly amountMinor: number;
}

export interface TaxSettlementTooLarge {
  readonly ok: false;
  readonly code: typeof TAX_SETTLEMENT_TOO_LARGE;
  readonly lineCount: number;
}

export interface TaxAmountOverflow {
  readonly ok: false;
  readonly code: typeof TAX_AMOUNT_OVERFLOW;
}

export type TaxSettlementResult = TaxSettlementPlan | TaxSettlementTooLarge | TaxAmountOverflow;

/** Runs `compute`; a total beyond the safe range becomes a result, other errors still throw. */
export function withinRange<T>(compute: () => T): T | TaxAmountOverflow {
  try {
    return compute();
  } catch (error) {
    if (!(error instanceof DomainError && error.code === "OVERFLOW")) throw error;
    return { ok: false, code: TAX_AMOUNT_OVERFLOW };
  }
}

interface GroupTotal extends AccountLine {
  readonly accountType: TaxDetail["accountType"];
  readonly signature: string;
  net: bigint;
  readonly details: TaxGroupDetail[];
}

const minor = (value: bigint) => checkedMinor(value, 0);
const sum = (values: readonly bigint[]) => values.reduce((total, value) => total + value, 0n);
const smaller = (a: bigint, b: bigint) => (a < b ? a : b);
const compareText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

function groupTotals(details: readonly TaxDetail[]): GroupTotal[] {
  const groups = new Map<string, GroupTotal>();
  for (const { entryId, lineNo, netMinor, ...detail } of details) {
    const signature = mapSignature(detail.dimensions);
    const key = JSON.stringify([detail.account, signature]);
    const group: GroupTotal = groups.get(key) ?? {
      account: detail.account,
      accountType: detail.accountType,
      dimensions: ordered(detail.dimensions),
      signature,
      net: 0n,
      details: [],
    };
    group.net += BigInt(netMinor);
    group.details.push({ entryId, lineNo, netMinor });
    groups.set(key, group);
  }
  return [...groups.values()].sort(
    (a, b) => compareText(a.account, b.account) || compareText(a.signature, b.signature),
  );
}

/** A line whose debit − credit equals `net`. */
function journalLine(lineNo: number, { account, dimensions }: AccountLine, net: bigint) {
  const debitMinor = minor(net > 0n ? net : 0n);
  const creditMinor = minor(net < 0n ? -net : 0n);
  return { lineNo, account, dimensions, debitMinor, creditMinor };
}

function numberedGroups(totals: readonly GroupTotal[]): TaxSettlementGroup[] {
  let lineNo = 0;
  return totals.map((group, index) => ({
    groupNo: index + 1,
    account: group.account,
    dimensions: group.dimensions,
    netMinor: minor(group.net),
    journalLineNo: group.net === 0n ? null : ++lineNo,
    details: group.details,
  }));
}

function netOf(totals: readonly GroupTotal[], accountType: TaxDetail["accountType"]) {
  const matching = totals.filter((group) => group.accountType === accountType);
  return sum(matching.map((group) => group.net));
}

/** Groups unclaimed details and plans the settlement journal (R6, R7). */
export function settlementPlan(
  details: readonly TaxDetail[],
  settlementAccount: string,
): TaxSettlementResult {
  return withinRange(() => planSettlement(details, settlementAccount));
}

function planSettlement(
  details: readonly TaxDetail[],
  settlementAccount: string,
): TaxSettlementPlan | TaxSettlementTooLarge {
  const totals = groupTotals(details);
  const input = netOf(totals, "ASSET");
  const output = -netOf(totals, "LIABILITY");
  const amount = output - input;
  const nonZero = totals.filter((group) => group.net !== 0n);
  const lineCount = nonZero.length + (amount === 0n ? 0 : 1);
  if (lineCount > TAX_SETTLEMENT_MAX_LINES) {
    return { ok: false, code: TAX_SETTLEMENT_TOO_LARGE, lineCount };
  }
  const groupLines = nonZero.map((group, index) => journalLine(index + 1, group, -group.net));
  const settlement = { account: settlementAccount, dimensions: {} };
  const settlementLines = amount === 0n ? [] : [journalLine(lineCount, settlement, -amount)];
  return {
    ok: true,
    groups: numberedGroups(totals),
    lines: [...groupLines, ...settlementLines],
    inputMinor: minor(input),
    outputMinor: minor(output),
    amountMinor: minor(amount),
  };
}

interface TaxEventAmount {
  readonly sequence: number;
  readonly amountMinor: number;
}

/** Effective position events in sequence order (R9). */
export type TaxPositionEvent =
  | (TaxEventAmount & { readonly kind: "statement"; readonly taxPeriod: string })
  | (TaxEventAmount & { readonly kind: "payment" });

/** A carry-forward credit, identified by the statement event that created it. */
export interface TaxCreditBatch {
  readonly sequence: number;
  readonly taxPeriod: string;
  readonly remainingMinor: number;
}

export interface TaxPosition {
  readonly ok: true;
  readonly payableMinor: number;
  readonly credits: readonly TaxCreditBatch[];
}

export interface TaxPaymentExceeds {
  readonly ok: false;
  readonly code: typeof TAX_PAYMENT_EXCEEDS;
  readonly sequence: number;
  readonly payableMinor: number;
}

export type TaxPositionResult = TaxPosition | TaxPaymentExceeds | TaxAmountOverflow;

interface PositionState {
  readonly payable: bigint;
  readonly credits: readonly { sequence: number; taxPeriod: string; remaining: bigint }[];
}

/** R9 ①: consume credits first-in first-out by creation, then add the rest to payable. */
function chargePayable(state: PositionState, amount: bigint): PositionState {
  let due = amount;
  const credits = state.credits.flatMap((batch) => {
    const used = smaller(due, batch.remaining);
    due -= used;
    return batch.remaining === used ? [] : [{ ...batch, remaining: batch.remaining - used }];
  });
  return { payable: state.payable + due, credits };
}

type BatchOrigin = Pick<TaxCreditBatch, "sequence" | "taxPeriod">;

/** R9 ②: offset payable first; only the excess becomes a new batch. */
function addCredit(state: PositionState, { sequence, taxPeriod }: BatchOrigin, credit: bigint) {
  const offset = smaller(state.payable, credit);
  const remaining = credit - offset;
  const credits =
    remaining === 0n ? state.credits : [...state.credits, { sequence, taxPeriod, remaining }];
  return { payable: state.payable - offset, credits };
}

/** Payable and carry-forward batches after the events, or the first payment above payable (R10). */
export function taxPosition(events: readonly TaxPositionEvent[]): TaxPositionResult {
  return withinRange(() => positionAfter(events));
}

function positionAfter(events: readonly TaxPositionEvent[]): TaxPosition | TaxPaymentExceeds {
  let state: PositionState = { payable: 0n, credits: [] };
  for (const event of events) {
    const amount = BigInt(event.amountMinor);
    if (event.kind === "statement") {
      state = amount < 0n ? addCredit(state, event, -amount) : chargePayable(state, amount);
    } else if (amount <= 0n || amount > state.payable) {
      const payableMinor = minor(state.payable);
      return { ok: false, code: TAX_PAYMENT_EXCEEDS, sequence: event.sequence, payableMinor };
    } else {
      state = { ...state, payable: state.payable - amount };
    }
  }
  const credits = state.credits.map(({ sequence, taxPeriod, remaining }) => ({
    sequence,
    taxPeriod,
    remainingMinor: minor(remaining),
  }));
  return { ok: true, payableMinor: minor(state.payable), credits };
}
