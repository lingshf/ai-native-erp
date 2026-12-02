import { StorageError } from "@erp/core/application";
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
 * code of the staged plan is a sandbox company there. Targets older than migration 031 have no
 * sandbox companies.
 */
export function rejectSandboxTargets(target: Database.Database, plan: Database.Database): void {
  const sandboxes = sandboxCompanies(target);
  if (sandboxes.size === 0) return;
  const planned = plan
    .prepare("SELECT DISTINCT company FROM planned WHERE company<>'' ORDER BY company")
    .pluck()
    .all() as string[];
  const hits = planned.filter((code) => sandboxes.has(code));
  if (hits.length) throw new SandboxTargetError(hits);
}

/** An unreadable file holds no sandbox company; the import's own checks report it as before. */
function sandboxCompanies(target: Database.Database): Set<string> {
  try {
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
  } catch {
    return new Set();
  }
}
