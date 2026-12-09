// GL-COST-05 (D1087) §3: the task's job costing sample and the month's ledger before posting —
// raw materials Dr 5,000.00, labour Dr 2,100.00, overhead Dr 1,150.00, each against finished
// goods (1420), which the check does not read — plus each case's own change.
import type { JobCostingPostingRequest } from "@erp/core/contracts/costing-posting";
import type { JobCostingInputs, JobCostingJobInputs } from "@erp/core/contracts/job-costing";
import { postManualJournal } from "./costing-gl-check.ts";
import { costingRequest } from "./costing-posting-ledger.ts";
import type { InventoryTestLedger } from "./inventory-ledger.ts";

const job = (
  status: JobCostingJobInputs["status"],
  [units, directMaterials, directLabour, labourHours]: readonly [string, string, string, string],
): JobCostingJobInputs => ({ status, units, directMaterials, directLabour, labourHours });
/** Rate 10.00 per hour; applied 500 / 400 / 200; 50.00 under-applied; WIP is J3's 1,100.00. */
export const glCost05Inputs: JobCostingInputs = {
  budgetedOverhead: "10000.00",
  budgetedLabourHours: "1000.00",
  actualOverhead: "1150.00",
  jobs: [
    job("sold", ["10", "2000.00", "1000.00", "50.00"]),
    job("finished", ["5", "1500.00", "800.00", "40.00"]),
    job("inProcess", ["4", "600.00", "300.00", "20.00"]),
  ],
};

export const glCost05Request = (changes: Partial<JobCostingPostingRequest> = {}) =>
  costingRequest({ sourceRef: "JC-GL-05", inputs: glCost05Inputs, ...changes });

interface Entry {
  readonly day: string;
  readonly debit: string;
  readonly credit: string;
  readonly amount: string;
}
interface Month {
  readonly rawMaterials: string;
  readonly overhead: string;
  readonly extra: readonly Entry[];
}
const usual = { rawMaterials: "5000.00", overhead: "1150.00", extra: [] };
/** §3's cases as the journals that make up their month; `agrees` is case 1, the shared base. */
export const glCost05Months = {
  agrees: usual,
  lastMonthWip: {
    ...usual,
    extra: [{ day: "2026-10-31", debit: "1410", credit: "1420", amount: "400.00" }],
  },
  overheadDiffers: { ...usual, overhead: "1200.00" },
  overheadShort: { ...usual, overhead: "1100.00" },
  overdrawn: { ...usual, rawMaterials: "4000.00" },
  otherEntries: {
    ...usual,
    extra: [{ day: "2026-11-15", debit: "1420", credit: "1410", amount: "300.00" }],
  },
} satisfies Record<string, Month>;
export type GlCost05Month = keyof typeof glCost05Months;

/** Posts one case's month for `company`. */
export async function seedGlCost05Month(
  env: InventoryTestLedger,
  company: string,
  month: GlCost05Month,
) {
  const { rawMaterials, overhead, extra }: Month = glCost05Months[month];
  const day = "2026-11-05";
  const entries: readonly Entry[] = [
    { day, debit: "1403", credit: "1420", amount: rawMaterials },
    { day, debit: "2211", credit: "1420", amount: "2100.00" },
    { day, debit: "5101", credit: "1420", amount: overhead },
    ...extra,
  ];
  for (const { day: on, ...legs } of entries) await postManualJournal(env, company, on, legs);
}
