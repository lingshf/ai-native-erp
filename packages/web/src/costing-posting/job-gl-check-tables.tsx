import type { ActivityGlCheckPool, JobGlCheck } from "@erp/core/contracts/costing-posting";
import type { CostingKey } from "./costing-labels.ts";
import {
  type AccountTableWords,
  ActivityGlCheckTable,
  type GlCheckShown,
  ProcessGlCheckTable,
  isZero,
} from "./gl-check-tables.tsx";

// GL-COST-05 §2 (D1087): the general ledger check under a job costing result. Work in process
// reuses the process table with job costing's own notes (`job`); the three transfer accounts
// reuse the cost pool table. Like GL-COST-04, the check only explains and never blocks posting.

/** Raw materials left negative is overdrawn; labour carries no note; overhead left over has one. */
const transferNotes = (accounts: readonly ActivityGlCheckPool[]) => {
  const [raw = "0.00", , overhead = "0.00"] = accounts.map(({ remaining }) => remaining);
  return [
    raw.startsWith("-") && !isZero(raw) && "costing.glCheck.overdrawn",
    !isZero(overhead) && "costing.glCheck.overheadReason",
  ].filter((key): key is CostingKey => Boolean(key));
};
const transferWords: AccountTableWords = {
  caption: "transfers",
  allocated: "transferred",
  reasons: transferNotes,
};

/** Work in process, then the raw materials, labour and overhead accounts this posting clears. */
export function JobGlCheckTables({ check, ...shown }: GlCheckShown & { check: JobGlCheck }) {
  return (
    <>
      <ProcessGlCheckTable check={check.workInProcess} job {...shown} />
      <ActivityGlCheckTable
        check={{ pools: check.transfers }}
        words={transferWords}
        {...shown}
        teaching={false}
      />
    </>
  );
}
