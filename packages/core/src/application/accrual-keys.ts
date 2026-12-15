import type { AccrualRequest } from "@erp/core/contracts/accrual";
import { v4shape } from "./costing-posting-keys.ts";
import type { JournalTools } from "./journals.ts";

// FG32-B §4 (D1049 ⑥): the stored command keys and every id derived from them. Nothing here reads
// the ledger, so a preview and its confirm derive the same journals, receipts and source refs.

type Hash = JournalTools["hash"];
/** `auto` is the key the period opening derives from the accrual itself (§4 D1209 ②). */
export type AccrualCommandRole = "create" | "rev" | "void" | "auto";
/** The three journals an accrual can write: A, then R or V reversing it. */
export type AccrualEntryRole = "post" | "rev" | "void";

/** The stored key: the client's key, named by company and command role (64 hex digits). */
export const accrualCommandKey = (
  hash: Hash,
  company: string,
  role: AccrualCommandRole,
  clientKey: string,
) => hash(["accrual-command-v1", company, role, clientKey]);

export const accrualId = (hash: Hash, company: string, commandKey: string) =>
  v4shape(hash(["accrual-id-v1", company, commandKey]));

/** The journal and receipt an accrual's entry writes, named by company, accrual and role. */
export function accrualEntryIds(hash: Hash, company: string, id: string, role: AccrualEntryRole) {
  const named = [company, id, role];
  return {
    journalId: v4shape(hash(["accrual-journal-id-v1", ...named])),
    receiptKey: v4shape(hash(["accrual-receipt-key-v1", ...named])),
  };
}

/** §4: `ACCRUE:<id>:post`, `ACCRUE:<id>:rev` or `ACCRUE:<id>:void` (at most 48 characters). */
export const accrualSourceRef = (id: string, role: AccrualEntryRole) => `ACCRUE:${id}:${role}`;

/** The request's own facts, so the same key with another request is `command_reused`. */
export function accrualRequestFingerprint(hash: Hash, request: AccrualRequest): string {
  const { kind, amountMinor, period, balanceAccount, plAccount } = request;
  const [name, basis] = [request.name.trim(), request.basis.trim()];
  return hash([
    "accrual-request-v1",
    kind,
    name,
    basis,
    amountMinor,
    period,
    balanceAccount,
    plAccount,
  ]);
}

/**
 * What a settlement row remembers of its command: which accrual, which outcome, and the preview
 * fingerprint the confirm sent (null for the automatic R, so its retry replays), so the same key
 * with another fingerprint is `command_reused` (§7: only the same request replays).
 */
export const accrualSettleFingerprint = (
  hash: Hash,
  company: string,
  id: string,
  role: string,
  previewFingerprint: string | null,
) => hash(["accrual-settle-command-v2", company, id, role, previewFingerprint]);
