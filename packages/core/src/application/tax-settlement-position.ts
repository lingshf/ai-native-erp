import {
  DomainError,
  TAX_PAYMENT_EXCEEDS,
  type TaxPosition,
  type TaxPositionEvent,
  checkedMinor,
  reconcileTax,
  taxPosition,
} from "@erp/core/domain";
import type { MasterDataRepository } from "./master-data.ts";
import { TaxSettlementError } from "./tax-settlement-errors.ts";
import type {
  TaxEventKind,
  TaxEventView,
  TaxSettlementSettings,
  TaxStoredEvent,
} from "./tax-settlement-repository.ts";

// TAX-03 (tax design §4 R5, R9, R13, §6): the events, effective events, position and
// reconciliation of a company.

export interface TaxLedgerState {
  readonly settings: TaxSettlementSettings | null;
  readonly events: readonly TaxEventView[];
  /** Statements and payments that are not cancelled, in sequence order (R13). */
  readonly effective: readonly TaxEventView[];
  /** The position over the effective events after the settings boundary (R5, R9). */
  readonly position: TaxPosition;
  readonly lastSequence: number;
}

const eventPrefixes: Record<TaxEventKind, string> = {
  statement: "TS",
  payment: "TP",
  cancel: "TC",
};

function eventViews(events: readonly TaxStoredEvent[]): TaxEventView[] {
  const cancellers = new Map(events.map((event) => [event.cancels, event.eventId]));
  return events.map((event) => ({ ...event, cancelledBy: cancellers.get(event.eventId) ?? null }));
}

/** The position after `events`; a payment above payable is TAX_PAYMENT_EXCEEDS (R10). */
export function checkedPosition(events: readonly TaxPositionEvent[]): TaxPosition {
  const result = taxPosition(events);
  if (result.ok) return result;
  if (result.code === TAX_PAYMENT_EXCEEDS)
    throw new TaxSettlementError(TAX_PAYMENT_EXCEEDS, {
      payableMinor: String(result.payableMinor),
    });
  throw new DomainError("OVERFLOW");
}

/** Effective events after the settings boundary, as the position counts them. */
export function positionEvents(state: Pick<TaxLedgerState, "settings" | "effective">) {
  const boundary = state.settings?.boundarySequence ?? 0;
  return state.effective
    .filter((event) => event.sequence > boundary)
    .map(
      ({ kind, sequence, amountMinor, taxPeriod }): TaxPositionEvent =>
        kind === "statement"
          ? { kind, sequence, amountMinor, taxPeriod: taxPeriod ?? "" }
          : { kind: "payment", sequence, amountMinor },
    );
}

const creditTotal = (position: TaxPosition): bigint =>
  position.credits.reduce((total, batch) => total + BigInt(batch.remainingMinor), 0n);

/** TAX-06: credits a statement of `amountMinor` would use and the payable after it (R9). */
export function statementOutcome(state: TaxLedgerState, taxPeriod: string, amountMinor: number) {
  const sequence = state.lastSequence + 1;
  const statement = { kind: "statement", sequence, amountMinor, taxPeriod } as const;
  const after = checkedPosition([...positionEvents(state), statement]);
  const offset = creditTotal(state.position) - creditTotal(after);
  const creditOffsetMinor = checkedMinor(offset > 0n ? offset : 0n, 0);
  return { creditOffsetMinor, payableAfterMinor: after.payableMinor };
}

export async function taxLedgerState(
  repo: MasterDataRepository,
  company: string,
): Promise<TaxLedgerState> {
  const settings = await repo.taxSettlementSettings(company);
  const events = eventViews(await repo.taxPositionEvents(company));
  const effective = events.filter((event) => event.kind !== "cancel" && !event.cancelledBy);
  const position = checkedPosition(positionEvents({ settings, effective }));
  const lastSequence = events.at(-1)?.sequence ?? 0;
  return { settings, events, effective, position, lastSequence };
}

/** `TS-`, `TP-` or `TC-` and six digits, numbered per company and kind. */
export function nextEventId(state: TaxLedgerState, kind: TaxEventKind): string {
  const count = state.events.filter((event) => event.kind === kind).length;
  return `${eventPrefixes[kind]}-${String(count + 1).padStart(6, "0")}`;
}

export function requiredSettings(state: TaxLedgerState): TaxSettlementSettings {
  if (!state.settings) throw new TaxSettlementError("TAX_SETTLEMENT_ACCOUNT_MISSING");
  return state.settings;
}

export const positionIsZero = (position: TaxPosition): boolean =>
  position.payableMinor === 0 && position.credits.length === 0;

const minorSum = (values: readonly number[]) =>
  checkedMinor(
    values.reduce((sum, value) => sum + BigInt(value), 0n),
    0,
  );

/** §6: ledger balances against unclaimed details, events and the position (D719). */
export async function taxReconciliation(repo: MasterDataRepository, company: string) {
  const state = await taxLedgerState(repo, company);
  const counted = positionEvents(state);
  const amounts = (kind: string) =>
    minorSum(counted.filter((event) => event.kind === kind).map((event) => event.amountMinor));
  const parts = await repo.taxReconciliationParts(company);
  const position = {
    current: state.position,
    statementsMinor: amounts("statement"),
    paymentsMinor: amounts("payment"),
  };
  const result = reconcileTax({ ...parts, position });
  if (!result.ok) throw new DomainError("OVERFLOW");
  const { ok, ...reconciliation } = result;
  return { ...parts, ...reconciliation };
}
