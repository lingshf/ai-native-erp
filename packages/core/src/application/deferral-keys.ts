import type { DeferralScheduleRequest } from "@erp/core/contracts/deferral-schedule";
import { v4shape } from "./costing-posting-keys.ts";
import type { JournalTools } from "./journals.ts";

// FG32-A §6 (D1049 ⑥): the stored command keys and every id derived from them. Nothing here reads
// the ledger, so a preview and its confirm derive the same journal, receipt and source ref.

type Hash = JournalTools["hash"];
export type DeferralCommandRole = "create" | "post" | "rev";

/** The stored key: the client's key, named by company and command role (64 hex digits). */
export const deferralCommandKey = (
  hash: Hash,
  company: string,
  role: DeferralCommandRole,
  clientKey: string,
) => hash(["deferral-command-v1", company, role, clientKey]);

export const deferralScheduleId = (hash: Hash, company: string, commandKey: string) =>
  v4shape(hash(["deferral-schedule-id-v1", company, commandKey]));

/** The request's own facts, so the same key with another request is `command_reused`. */
export function deferralRequestFingerprint(hash: Hash, request: DeferralScheduleRequest): string {
  const { kind, method, totalMinor, startDate, endDate } = request;
  const { balanceAccount, plAccount, sourceJournalId } = request;
  return hash([
    "deferral-request-v1",
    kind,
    method,
    request.name.trim(),
    totalMinor,
    startDate,
    endDate,
    balanceAccount,
    plAccount,
    sourceJournalId,
  ]);
}

/** One DEFER journal of a schedule: its period, its attempt and whether it posts or reverses. */
export interface DeferralEntryKey {
  readonly scheduleId: string;
  readonly period: string;
  readonly attempt: number;
  readonly role: "post" | "rev";
}

/** The journal and receipt an entry writes, named by company and the entry itself. */
export function deferralEntryIds(hash: Hash, company: string, entry: DeferralEntryKey) {
  const { scheduleId, period, attempt, role } = entry;
  const named = [company, scheduleId, period, attempt, role];
  return {
    journalId: v4shape(hash(["deferral-journal-id-v1", ...named])),
    receiptKey: v4shape(hash(["deferral-receipt-key-v1", ...named])),
  };
}

/** §6: `DEFER:<id>:<YYYY-MM>:post`, later attempts `:post:N`; a reversal keeps its attempt. */
export function deferralSourceRef(entry: DeferralEntryKey): string {
  const ref = `DEFER:${entry.scheduleId}:${entry.period}:${entry.role}`;
  return entry.attempt === 1 ? ref : `${ref}:${entry.attempt}`;
}

/** The entry preview's fingerprint: the entry plus the planner's fingerprint of the ledger. */
export const deferralEntryFingerprint = (
  hash: Hash,
  entry: DeferralEntryKey,
  planFingerprint: string,
) =>
  hash([
    "deferral-entry-preview-v1",
    entry.scheduleId,
    entry.period,
    entry.attempt,
    entry.role,
    planFingerprint,
  ]);
