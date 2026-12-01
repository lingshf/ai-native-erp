import {
  convertToAccounting,
  divideRounded,
  type FxConversion,
  type FxResult,
  fxFailure,
  isSafeMinor,
  sumOf,
} from "./fx.ts";

// Continuous revaluation by increments and journal packing (fx design §7.2; D740, D770, D772).
// Pure: the caller supplies balances as of the revaluation date and the closing rate.

export const REVALUATION_MAX_LINES = 500;

export interface RevaluationDeltaInput {
  /** Transaction balance as of the revaluation date. */
  readonly balanceMinor: bigint;
  /** Closing rate and scales. */
  readonly conversion: FxConversion;
  /** Current accounting basis: H remaining + U for items, GL balance for accounts. */
  readonly currentAccountingMinor: bigint;
  /** Transaction remaining of each segment in (control account, dimension key) order; empty for accounts. */
  readonly segmentsRemainingMinor: readonly bigint[];
}

export interface RevaluationDelta {
  readonly targetMinor: bigint;
  readonly deltaMinor: bigint;
  readonly segmentDeltasMinor: readonly bigint[];
}

function largestIndex(values: readonly bigint[]): number {
  let largest = 0;
  values.forEach((value, index) => {
    if (value > values[largest]) largest = index;
  });
  return largest;
}

/** Pro rata by remaining; the rounding tail goes to the largest segment, the first one on a tie. */
export function allocate(deltaMinor: bigint, remaining: readonly bigint[]): bigint[] {
  const total = sumOf(remaining);
  const shares = remaining.map((part) => divideRounded(deltaMinor * part, total));
  shares[largestIndex(remaining)] += deltaMinor - sumOf(shares);
  return shares;
}

const isValidSegmentation = (balanceMinor: bigint, segments: readonly bigint[]) =>
  segments.length === 0 ||
  (segments.every((part) => part >= 0n) && balanceMinor > 0n && sumOf(segments) === balanceMinor);

/** Delta = target at the closing rate − current basis; only the delta is posted. */
export function revaluationDelta(input: RevaluationDeltaInput): FxResult<RevaluationDelta> {
  if (!isValidSegmentation(input.balanceMinor, input.segmentsRemainingMinor)) {
    return fxFailure("amount_invalid");
  }
  const target = convertToAccounting(input.balanceMinor, input.conversion);
  if (!target.ok) return target;
  const deltaMinor = target.amountMinor - input.currentAccountingMinor;
  if (!isSafeMinor(deltaMinor)) return fxFailure("overflow");
  const segmentDeltasMinor =
    input.segmentsRemainingMinor.length === 0
      ? []
      : allocate(deltaMinor, input.segmentsRemainingMinor);
  return { ok: true, targetMinor: target.amountMinor, deltaMinor, segmentDeltasMinor };
}

export interface UnrealizedAccounts {
  readonly unrealizedGain: string;
  readonly unrealizedLoss: string;
}

export interface RevaluationControlKey {
  readonly controlAccount: string;
  readonly dimensionKey: string;
}

export interface RevaluationObjectDelta extends RevaluationControlKey {
  /** Signed change on the control account; positive = debit. */
  readonly deltaMinor: bigint;
}

export interface RevaluationLine {
  readonly account: string;
  readonly dimensionKey: string;
  readonly debitMinor: bigint;
  readonly creditMinor: bigint;
}

export interface RevaluationJournal {
  /** The packing units (control keys) carried in full by this journal. */
  readonly units: readonly RevaluationControlKey[];
  readonly lines: readonly RevaluationLine[];
  /** Sum of the control-key deltas in this journal. */
  readonly deltaMinor: bigint;
}

interface PackingUnit extends RevaluationControlKey {
  netMinor: bigint;
  gainMinor: bigint;
  lossMinor: bigint;
}

const keyOf = (account: string, dimensionKey: string) => JSON.stringify([account, dimensionKey]);

function packingUnits(deltas: readonly RevaluationObjectDelta[]): PackingUnit[] {
  const units = new Map<string, PackingUnit>();
  for (const { controlAccount, dimensionKey, deltaMinor } of deltas) {
    const key = keyOf(controlAccount, dimensionKey);
    const unit = units.get(key) ?? {
      controlAccount,
      dimensionKey,
      netMinor: 0n,
      gainMinor: 0n,
      lossMinor: 0n,
    };
    unit.netMinor += deltaMinor;
    if (deltaMinor > 0n) unit.gainMinor += deltaMinor;
    else unit.lossMinor -= deltaMinor;
    units.set(key, unit);
  }
  return [...units.values()];
}

/** Debit-positive signed amount as a journal line. */
const lineOf = (account: string, dimensionKey: string, signedMinor: bigint): RevaluationLine => ({
  account,
  dimensionKey,
  debitMinor: signedMinor > 0n ? signedMinor : 0n,
  creditMinor: signedMinor < 0n ? -signedMinor : 0n,
});

/**
 * Net control line (none when 0) plus the gain and loss lines kept apart (D772). A debit to the
 * control account (asset up or liability down) is credited to gain; a credit is debited to loss.
 */
function unitLines(unit: PackingUnit, accounts: UnrealizedAccounts): RevaluationLine[] {
  const { controlAccount, dimensionKey, netMinor, gainMinor, lossMinor } = unit;
  const lines: RevaluationLine[] = [];
  if (netMinor !== 0n) lines.push(lineOf(controlAccount, dimensionKey, netMinor));
  if (gainMinor !== 0n) lines.push(lineOf(accounts.unrealizedGain, dimensionKey, -gainMinor));
  if (lossMinor !== 0n) lines.push(lineOf(accounts.unrealizedLoss, dimensionKey, lossMinor));
  return lines;
}

interface JournalDraft {
  readonly units: RevaluationControlKey[];
  readonly lines: Map<string, RevaluationLine>;
  deltaMinor: bigint;
}

const emptyDraft = (): JournalDraft => ({ units: [], lines: new Map(), deltaMinor: 0n });

const addedLineCount = (draft: JournalDraft, lines: readonly RevaluationLine[]) =>
  lines.filter((line) => !draft.lines.has(keyOf(line.account, line.dimensionKey))).length;

/** Counter lines with the same (account, dimension key) are summed within a journal. */
function addUnit(draft: JournalDraft, unit: PackingUnit, lines: readonly RevaluationLine[]) {
  draft.units.push({ controlAccount: unit.controlAccount, dimensionKey: unit.dimensionKey });
  draft.deltaMinor += unit.netMinor;
  for (const line of lines) {
    const key = keyOf(line.account, line.dimensionKey);
    const existing = draft.lines.get(key);
    const merged = existing && {
      ...line,
      debitMinor: existing.debitMinor + line.debitMinor,
      creditMinor: existing.creditMinor + line.creditMinor,
    };
    draft.lines.set(key, merged ?? line);
  }
}

function packDrafts(
  units: readonly PackingUnit[],
  accounts: UnrealizedAccounts,
  maxLines: number,
): FxResult<{ readonly drafts: readonly JournalDraft[] }> {
  const drafts: JournalDraft[] = [];
  let draft = emptyDraft();
  for (const unit of units) {
    const lines = unitLines(unit, accounts);
    if (lines.length === 0) continue;
    if (lines.length > maxLines) return fxFailure("unit_exceeds_line_limit");
    if (draft.lines.size > 0 && draft.lines.size + addedLineCount(draft, lines) > maxLines) {
      drafts.push(draft);
      draft = emptyDraft();
    }
    addUnit(draft, unit, lines);
  }
  if (draft.lines.size > 0) drafts.push(draft);
  return { ok: true, drafts };
}

const draftIsSafe = (draft: JournalDraft) =>
  isSafeMinor(draft.deltaMinor) &&
  [...draft.lines.values()].every(
    (line) => isSafeMinor(line.debitMinor) && isSafeMinor(line.creditMinor),
  );

/**
 * One unit per control key, never split; a new journal starts when the next unit would exceed the
 * limit. The limit is at most 500 lines including counter lines (D772); a unit that cannot fit in
 * one journal is a failure.
 */
export function packRevaluationJournals(
  deltas: readonly RevaluationObjectDelta[],
  accounts: UnrealizedAccounts,
  maxLines = REVALUATION_MAX_LINES,
): FxResult<{ readonly journals: readonly RevaluationJournal[] }> {
  if (accounts.unrealizedGain === accounts.unrealizedLoss) {
    return fxFailure("accounts_not_distinct");
  }
  if (!Number.isInteger(maxLines) || maxLines < 1 || maxLines > REVALUATION_MAX_LINES) {
    return fxFailure("line_limit_invalid");
  }
  const packed = packDrafts(packingUnits(deltas), accounts, maxLines);
  if (!packed.ok) return packed;
  if (!packed.drafts.every(draftIsSafe)) return fxFailure("overflow");
  const journals = packed.drafts.map(({ units, lines, deltaMinor }) => ({
    units,
    lines: [...lines.values()],
    deltaMinor,
  }));
  return { ok: true, journals };
}
