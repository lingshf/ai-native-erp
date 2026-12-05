import { StorageError } from "@erp/core/application/storage";
import type Database from "better-sqlite3";

/** D842: an import may never write into a sandbox (demo or practice) company. */
export class SandboxTargetError extends StorageError {
  readonly reason = "SANDBOX_TARGET";
  readonly companies: readonly string[];
  constructor(companies: readonly string[]) {
    super("CONFLICT");
    this.companies = companies;
    this.message = `Import target holds sandbox companies (${companies.join(", ")}); a legacy import never writes demo or practice data.`;
  }
}

/**
 * Read-only check run before any write to an existing target: rejects the import when a company
 * code of the staged plan is a sandbox company there. A target without the column (older than
 * migration 031) has no sandbox companies. With `deferUnreadable`, a read failure returns false
 * instead of throwing, so the caller can report its own earlier errors first; it must then call
 * again strictly before any writable reopen. A read failure is never treated as "no sandbox".
 */
export function rejectSandboxTargets(
  target: Database.Database,
  plan: Database.Database,
  { deferUnreadable = false } = {},
): boolean {
  let sandboxes: Set<string>;
  try {
    sandboxes = sandboxCompanies(target);
  } catch (error) {
    if (deferUnreadable) return false;
    throw error;
  }
  if (sandboxes.size === 0) return true;
  const planned = plan
    .prepare("SELECT DISTINCT company FROM planned WHERE company<>'' ORDER BY company")
    .pluck()
    .all() as string[];
  const hits = planned.filter((code) => sandboxes.has(code));
  if (hits.length) throw new SandboxTargetError(hits);
  return true;
}

function sandboxCompanies(target: Database.Database): Set<string> {
  const flagged = target
    .prepare("SELECT 1 FROM pragma_table_info('ledger_companies') WHERE name='sandbox'")
    .get();
  if (!flagged) return new Set();
  return new Set(
    target
      .prepare("SELECT company_id FROM ledger_companies WHERE sandbox=1")
      .pluck()
      .all() as string[],
  );
}
