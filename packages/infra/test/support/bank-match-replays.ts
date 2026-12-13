// FG26 §8 (e): fg26-verify.py's validity and re-match scenarios, replayed in order on one ledger.
import { expect } from "vitest";
import type { BankMatchLedger } from "./bank-match-ledger.ts";

/** Runs L1, L6, L8, L9 and L3 against `ledger`. */
export function replayMatchValidity(ledger: BankMatchLedger): void {
  replayOriginalReversed(ledger);
  replayAdjustmentReversed(ledger);
  replayCorrectionReversed(ledger);
  replayCorrectionOriginalReversed(ledger);
  replayOrdinaryUnmatch(ledger);
}

/** L1: the original voucher is reversed by its own module, then the line re-matches B1b. */
function replayOriginalReversed(ledger: BankMatchLedger): void {
  expect(ledger.match(1, "B1", "amountDate")).toBe("ok");
  expect(ledger.match(1, "B1b", "manual")).toBe("ABORT bank match conflict");
  ledger.reverse("B1");
  expect(ledger.match(1, "B1", "manual")).toBe("ABORT bank match conflict");
  expect(ledger.match(1, "B1b", "manual")).toBe("ok");
  expect(ledger.lineNet(1)).toBe(1_200_000);
}

/** L6: an adjustment cannot be unmatched, only reversed; after that the line is adjusted again. */
function replayAdjustmentReversed(ledger: BankMatchLedger): void {
  const first = ledger.bankEntry(6, "fee", -3_500);
  expect(first.outcome).toBe("ok");
  expect(ledger.unmatch(6)).toBe("ABORT reverse_required");
  ledger.reverse(first.entry);
  expect(ledger.validMatchCount(6)).toBe(0);
  expect(ledger.lineNet(6)).toBe(0);
  expect(ledger.bankEntry(6, "fee", -3_500).outcome).toBe("ok");
  expect(ledger.lineNet(6)).toBe(-3_500);
}

/** L8: 1,000.00 against B9 999.99; the correction is reversed, so a new one-minor correction. */
function replayCorrectionReversed(ledger: BankMatchLedger): void {
  const first = ledger.bankEntry(8, "correction", 1, "B9");
  expect(first.outcome).toBe("ok");
  ledger.reverse(first.entry);
  expect(ledger.match(8, "B9", "manual")).toBe("amount_mismatch");
  expect(ledger.bankEntry(8, "correction", 1, "B9").outcome).toBe("ok");
  expect(ledger.lineNet(8)).toBe(100_000);
}

/** L9: the correction's original is reversed while the correction entry is still live. */
function replayCorrectionOriginalReversed(ledger: BankMatchLedger): void {
  const correction = ledger.bankEntry(9, "correction", 1, "B11");
  expect(correction.outcome).toBe("ok");
  ledger.reverse("B11");
  expect(ledger.validMatchCount(9)).toBe(0);
  expect(ledger.bankEntry(9, "other", 50_000).outcome).toBe("ABORT reverse_required");
  ledger.post("B11b", 50_000, "TRADE");
  expect(ledger.match(9, "B11b", "manual")).toBe("ABORT reverse_required");
  ledger.reverse(correction.entry);
  expect(ledger.match(9, "B11b", "manual")).toBe("ok");
  expect(ledger.lineNet(9)).toBe(50_000);
}

/** L3: an ordinary match can be unmatched and the line matched again. */
function replayOrdinaryUnmatch(ledger: BankMatchLedger): void {
  expect(ledger.match(3, "B4", "reference")).toBe("ok");
  expect(ledger.unmatch(3)).toBe("ok");
  expect(ledger.match(3, "B3", "manual")).toBe("ok");
  expect(ledger.validMatchCount(3)).toBe(1);
}
