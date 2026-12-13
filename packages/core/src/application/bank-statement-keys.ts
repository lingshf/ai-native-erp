import { v4shape } from "./costing-posting-keys.ts";
import type { BankStatementFacts } from "./bank-statement-repository.ts";
import type { JournalTools } from "./journals.ts";

// FG26-A §2, §4: every id derived from a command key, and the preview fingerprint. The hash takes
// only safe numbers, so minor amounts travel as decimal text.

type Hash = JournalTools["hash"];

export const bankAccountId = (hash: Hash, company: string, commandKey: string) =>
  v4shape(hash(["bank-account-id-v1", company, commandKey]));

export const bankStatementId = (hash: Hash, company: string, commandKey: string) =>
  v4shape(hash(["bank-statement-id-v1", company, commandKey]));

/** What continuity was judged against: the previous statement, or the ledger for the first one. */
export type ContinuityBasis =
  | { readonly previous: { readonly id: string; readonly closingMinor: bigint } }
  | { readonly ledgerMinor: bigint };

const basisParts = (basis: ContinuityBasis) =>
  "previous" in basis
    ? ["previous", basis.previous.id, basis.previous.closingMinor.toString()]
    : ["ledger", basis.ledgerMinor.toString()];

/** The statement as previewed plus its continuity basis: a change to either makes confirm `stale`. */
export function bankStatementFingerprint(
  hash: Hash,
  company: string,
  facts: BankStatementFacts,
  basis: ContinuityBasis,
): string {
  return hash([
    "bank-statement-preview-v1",
    company,
    facts.bankAccount,
    facts.number,
    facts.replacesNumber,
    facts.startDate,
    facts.endDate,
    facts.openingMinor.toString(),
    facts.closingMinor.toString(),
    facts.fileSha256,
    basisParts(basis),
  ]);
}
