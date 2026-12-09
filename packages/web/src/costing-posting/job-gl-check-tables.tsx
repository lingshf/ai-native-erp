import type { ActivityGlCheckPool, JobGlCheck } from "@erp/core/contracts/costing-posting";
import type { CostingKey } from "./costing-labels.ts";
import {
  CheckTable,
  type GlCheckShown,
  ProcessGlCheckTable,
  type WipReasonKeys,
  isZero,
  signedText,
} from "./gl-check-tables.tsx";

// GL-COST-05 §2 (D1087): the general ledger check under a job costing result. Work in process
// reuses the process table with job costing's own notes; the three transfer accounts reuse the
// cost pool columns. Like GL-COST-04, the check only explains and never blocks posting.

const jobWipReasons: WipReasonKeys = {
  opening: "costing.glCheck.jobOpeningReason",
  otherEntries: "costing.glCheck.jobOtherEntries",
};

/** The note each transfer row may carry, in §1's order: raw materials, labour, overhead. */
const transferReasons: readonly ((remaining: string) => CostingKey | undefined)[] = [
  (remaining) =>
    !isZero(remaining) && remaining.startsWith("-") ? "costing.glCheck.overdrawn" : undefined,
  () => undefined,
  (remaining) => (isZero(remaining) ? undefined : "costing.glCheck.overheadReason"),
];

function TransferGlCheckTable({
  transfers,
  ...shown
}: GlCheckShown & { transfers: readonly ActivityGlCheckPool[] }) {
  const { t } = shown;
  const signed = (value: string) => signedText(value, shown);
  const remaining = (value: string) =>
    isZero(value) ? `${signed(value)} · ${t("costing.glCheck.netsToZero")}` : signed(value);
  const rows = transfers.map((row) => [
    row.account,
    signed(row.monthBalance),
    signedText(row.allocated, shown, true),
    remaining(row.remaining),
  ]);
  const reasons = transfers
    .map((row, index) => transferReasons[index]?.(row.remaining))
    .filter((key): key is CostingKey => key !== undefined)
    .map((key) => t(key));
  const heads = ["account", "monthBalance", "transferred", "remaining"] as const;
  return (
    <CheckTable
      caption={t("costing.glCheck.transfers")}
      heads={heads.map((head) => t(`costing.glCheck.${head}`))}
      rows={rows}
      reasons={reasons}
      {...shown}
    />
  );
}

/** Work in process, then the raw materials, labour and overhead accounts this posting clears. */
export function JobGlCheckTables({ check, ...shown }: GlCheckShown & { check: JobGlCheck }) {
  return (
    <>
      <ProcessGlCheckTable check={check.workInProcess} reasonKeys={jobWipReasons} {...shown} />
      <TransferGlCheckTable transfers={check.transfers} {...shown} teaching={false} />
    </>
  );
}
