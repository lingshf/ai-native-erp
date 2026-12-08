// AI-22 (D1067) web fixtures: one recorded run per source type, as `GET costing-postings/:runId` returns
// it — MA-15's job, MA-8's FIFO process and MA-7's activity figures (`costing-posting-main.json`).
import { ma7ActivityCosting } from "@erp/core/textbook";

export const runIds = {
  jobCosting: "75dc3c06-12ec-4722-a545-14fa1f37ad19",
  processCosting: "441b8535-bc92-4c66-b767-b1653d5054c9",
  activityCosting: "5a0f1c4e-2b8d-4f3a-9c6e-7d1b2a3c4e5f",
} as const;
export type SourceType = keyof typeof runIds;

const line = (lineNo: number, role: string, account: string, debit: string, credit: string) => ({
  ...{ lineNo, role, account, debit, credit, dimensions: {} },
});
const recorded = (sourceType: SourceType, sourceRef: string) => ({
  ...{ runId: runIds[sourceType], sourceType, sourceRef, period: "2026-11" },
  ...{ accountingDate: "2026-11-30", recordedAt: "2026-12-08T18:07:51.380Z" },
  ...{ postingJournalId: "41c05c79-5e5c-4222-9581-67ae23c22ae0", reversalJournalId: null },
});
const job = (status: string, units: string, materials: string, labour: string, hours: string) => ({
  ...{ status, units, directMaterials: materials, directLabour: labour, labourHours: hours },
});
const costedJob = (
  job: string,
  status: string,
  units: string,
  costs: string[],
  unit: string | null,
) => {
  const [directMaterials, directLabour, appliedOverhead, totalCost] = costs;
  return {
    job,
    status,
    units,
    directMaterials,
    directLabour,
    appliedOverhead,
    totalCost,
    unitCost: unit,
  };
};

const jobDetail = {
  ...recorded("jobCosting", "JC-2026-11"),
  inputs: {
    ...{
      budgetedOverhead: "480000.00",
      budgetedLabourHours: "16000.00",
      actualOverhead: "63500.00",
    },
    jobs: [
      job("sold", "100", "40000.00", "24000.00", "1200.00"),
      job("finished", "50", "18000.00", "9000.00", "450.00"),
      job("inProcess", "80", "22000.00", "8000.00", "400.00"),
    ],
  },
  accounts: {
    ...{ workInProcess: "1410", finishedGoods: "1420", costOfGoodsSold: "5401" },
    ...{ rawMaterials: "1403", labour: "2211", overhead: "5101" },
  },
  figures: {
    predeterminedRate: "30.0000",
    jobs: [
      costedJob("J1", "sold", "100", ["40000.00", "24000.00", "36000.00", "100000.00"], "1000.00"),
      costedJob("J2", "finished", "50", ["18000.00", "9000.00", "13500.00", "40500.00"], "810.00"),
      costedJob("J3", "inProcess", "80", ["22000.00", "8000.00", "12000.00", "42000.00"], null),
    ],
    totals: {
      ...{ directMaterials: "80000.00", directLabour: "41000.00" },
      ...{ appliedOverhead: "61500.00", totalCost: "182500.00" },
    },
    ...{ workInProcess: "42000.00", finishedGoods: "40500.00", costOfGoodsSold: "100000.00" },
    ...{ actualOverhead: "63500.00", overheadDifference: "2000.00", differenceEffect: "under" },
    adjustedCostOfGoodsSold: "102000.00",
  },
  lines: [
    line(1, "workInProcess", "1410", "42000.00", "0.00"),
    line(2, "finishedGoods", "1420", "40500.00", "0.00"),
    line(3, "costOfGoodsSold", "5401", "102000.00", "0.00"),
    line(4, "rawMaterials", "1403", "0.00", "80000.00"),
    line(5, "labour", "2211", "0.00", "41000.00"),
    line(6, "overhead", "5101", "0.00", "63500.00"),
  ],
};

const processDetail = {
  ...recorded("processCosting", "PC-2026-11"),
  method: "fifo",
  inputs: {
    ...{ openingUnits: "200", openingCompletion: "50", openingMaterials: "4000.00" },
    ...{ openingConversion: "1480.00", unitsStarted: "1000", unitsCompleted: "900" },
    ...{ endingCompletion: "40", currentMaterials: "26000.00", currentConversion: "23000.00" },
  },
  accounts: {
    finishedGoods: "1420",
    workInProcess: "1410",
    rawMaterials: "1403",
    conversion: "5101",
  },
  figures: {
    ...{ openingWip: "5480.00", currentMaterials: "26000.00", currentConversion: "23000.00" },
    ...{ totalCost: "54480.00", completed: "43680.00", endingWip: "10800.00" },
    ...{ postedEndingWip: "10800.00", roundingAdjustment: "0.00" },
  },
  lines: [
    line(1, "finishedGoods", "1420", "43680.00", "0.00"),
    line(2, "workInProcess", "1410", "5320.00", "0.00"),
    line(3, "rawMaterials", "1403", "0.00", "26000.00"),
    line(4, "conversion", "5101", "0.00", "23000.00"),
  ],
};

const activityDetail = {
  ...recorded("activityCosting", "AC-2026-11"),
  inputs: ma7ActivityCosting.inputs,
  accounts: { workInProcess: "1410", pools: ["5101", "5101", "5101"] },
  figures: {
    totalCost: "100000.00",
    products: [
      { name: "A", abcOverhead: "58000.00" },
      { name: "B", abcOverhead: "42000.00" },
    ],
    ...{ allocatedShown: "100000.00", roundingAdjustment: "0.00" },
  },
  lines: [
    { ...line(1, "workInProcess", "1410", "100000.00", "0.00"), activity: null },
    { ...line(2, "activityPool", "5101", "0.00", "30000.00"), activity: 1 },
    { ...line(3, "activityPool", "5101", "0.00", "20000.00"), activity: 2 },
    { ...line(4, "activityPool", "5101", "0.00", "50000.00"), activity: 3 },
  ],
};

/** The recorded run of `sourceType`, still posted or already reversed. */
export function runDetail(sourceType: SourceType, reversed = false) {
  const details = {
    jobCosting: jobDetail,
    processCosting: processDetail,
    activityCosting: activityDetail,
  };
  const reversalJournalId = reversed ? "f3d534fc-e993-42a2-a76c-076537a90466" : null;
  return { ...details[sourceType], reversalJournalId };
}
