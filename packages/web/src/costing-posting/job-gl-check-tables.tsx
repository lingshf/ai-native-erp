import type { ActivityGlCheckPool, JobGlCheck } from "@erp/core/contracts/costing-posting";
import type { CostingKey } from "./costing-labels.ts";
import {
  type AccountTableWords,
  ActivityGlCheckTable,
  type GlCheckShown,
  ProcessGlCheckTable,
  type WipReasonKeys,
  isZero,
} from "./gl-check-tables.tsx";

// GL-COST-05 §2 (D1087): the general ledger check under a job costing result. Work in process
// reuses the process table with job costing's own notes; the three transfer accounts reuse the
// cost pool table. Like GL-COST-04, the check only explains and never blocks posting.

const jobWipReasons: WipReasonKeys = {
  opening: "costing.glCheck.jobOpeningReason",
  otherEntries: "costing.glCheck.jobOtherEntries",
};

/** Raw materials left negative is overdrawn; labour carries no note; overhead left over has one. */
const transferNotes = ([rawMaterials, , overhead]: readonly ActivityGlCheckPool[]) => {
  const notes: CostingKey[] = [];
  const raw = rawMaterials?.remaining ?? "0.00";
  if (!isZero(raw) && raw.startsWith("-")) notes.push("costing.glCheck.overdrawn");
  if (!isZero(overhead?.remaining ?? "0.00")) notes.push("costing.glCheck.overheadReason");
  return notes;
};
const transferWords: AccountTableWords = {
  caption: "costing.glCheck.transfers",
  allocated: "costing.glCheck.transferred",
  reasons: transferNotes,
};

/** Work in process, then the raw materials, labour and overhead accounts this posting clears. */
export function JobGlCheckTables({ check, ...shown }: GlCheckShown & { check: JobGlCheck }) {
  return (
    <>
      <ProcessGlCheckTable check={check.workInProcess} reasonKeys={jobWipReasons} {...shown} />
      <ActivityGlCheckTable
        check={{ pools: check.transfers }}
        words={transferWords}
        {...shown}
        teaching={false}
      />
    </>
  );
}
