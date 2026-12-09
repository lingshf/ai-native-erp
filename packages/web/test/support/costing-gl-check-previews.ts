import type {
  ActivityGlCheck,
  JobGlCheck,
  ProcessGlCheck,
} from "@erp/core/contracts/costing-posting";

// GL-COST-04 (D1078) web fixtures: process and activity costing previews as `POST preview` returns
// them, each with or without `glCheck` and `existing`. Amounts are hand constants.

const fingerprint = "a".repeat(64);
const line = (role: string, account: string, debit: string, credit: string) => ({
  ...{ role, account, name: account, category: "ASSET", reportGroup: "inventory" },
  ...{ debit, credit, dimensions: {} },
});

/** Opening ledger Dr 5,180.00 vs costing 5,480.00 (Cr 300.00); after posting both 10,800.00. */
export const processDiffers: ProcessGlCheck = {
  account: "1410",
  opening: { ledger: "5180.00", costing: "5480.00", difference: "-300.00" },
  afterPosting: { ledger: "10800.00", costing: "10800.00", difference: "0.00" },
};
export const processAgrees: ProcessGlCheck = {
  account: "1410",
  opening: { ledger: "5480.00", costing: "5480.00", difference: "0.00" },
  afterPosting: { ledger: "10800.00", costing: "10800.00", difference: "0.00" },
};
/** 5101 nets to zero; 5401 keeps Dr 200.00 after its Cr 20,000.00 allocation. */
export const activityCheck: ActivityGlCheck = {
  pools: [
    { account: "5101", monthBalance: "80000.00", allocated: "80000.00", remaining: "0.00" },
    { account: "5401", monthBalance: "20200.00", allocated: "20000.00", remaining: "200.00" },
  ],
};

type Extra = { glCheck?: unknown; existing?: { runId: string; sameCommand: boolean } };

export const processPreview = (extra: Extra) => ({
  status: "ok",
  sourceType: "processCosting",
  method: "fifo",
  figures: {
    ...{ openingWip: "5480.00", currentMaterials: "0.00", currentConversion: "0.00" },
    ...{ totalCost: "5480.00", completed: "0.00", endingWip: "5480.00" },
    ...{ postedEndingWip: "5480.00", roundingAdjustment: "0.00" },
  },
  lines: [
    line("workInProcess", "1410", "5320.00", "0.00"),
    line("conversion", "2211", "0.00", "5320.00"),
  ],
  fingerprint,
  ...extra,
});

export const activityPreview = (extra: Extra) => ({
  status: "ok",
  sourceType: "activityCosting",
  figures: {
    totalCost: "100000.00",
    products: [],
    allocatedShown: "100000.00",
    roundingAdjustment: "0.00",
  },
  lines: [
    { ...line("workInProcess", "1410", "100000.00", "0.00"), activity: null },
    { ...line("activityPool", "5101", "0.00", "80000.00"), activity: 1 },
    { ...line("activityPool", "5401", "0.00", "20000.00"), activity: 2 },
  ],
  fingerprint,
  ...extra,
});

export const invalidPreview = {
  status: "invalid",
  issues: [{ path: "sourceRef", code: "required" }],
};

// GL-COST-05 (D1087): §3's job costing sample — WIP 1,100.00; transfers 4,100.00 / 2,100.00 /
// 1,150.00 — with each case's check.
const wip = (opening: string[], afterPosting: string[]) => {
  const row = ([ledger = "", costing = "", difference = ""]: string[]) => ({
    ledger,
    costing,
    difference,
  });
  return { account: "1410", opening: row(opening), afterPosting: row(afterPosting) };
};
const transfer = (account: string, monthBalance: string, allocated: string, remaining: string) => ({
  ...{ account, monthBalance, allocated, remaining },
});
const labourTransfer = transfer("2211", "2100.00", "2100.00", "0.00");
/** Case 1: everything agrees, every transfer account but raw materials nets to zero. */
export const jobAgrees: JobGlCheck = {
  workInProcess: wip(["0.00", "0.00", "0.00"], ["1100.00", "1100.00", "0.00"]),
  transfers: [
    transfer("1403", "5000.00", "4100.00", "900.00"),
    labourTransfer,
    transfer("5101", "1150.00", "1150.00", "0.00"),
  ],
};
/** Cases 2, 3 and 4 at once: last month's WIP, overhead Dr 50.00 left, raw materials overdrawn. */
export const jobDiffers: JobGlCheck = {
  workInProcess: wip(["400.00", "0.00", "400.00"], ["1500.00", "1100.00", "400.00"]),
  transfers: [
    transfer("1403", "4000.00", "4100.00", "-100.00"),
    labourTransfer,
    transfer("5101", "1200.00", "1150.00", "50.00"),
  ],
};
/** Case 5 with case 3's variant: Cr 300.00 of other entries on WIP, overhead Cr 50.00 left. */
export const jobOtherEntries: JobGlCheck = {
  workInProcess: wip(["0.00", "0.00", "0.00"], ["800.00", "1100.00", "-300.00"]),
  transfers: [
    transfer("1403", "5000.00", "4100.00", "900.00"),
    labourTransfer,
    transfer("5101", "1100.00", "1150.00", "-50.00"),
  ],
};

const costedJob = (job: string, status: string, units: string, costs: string[]) => {
  const [directMaterials, directLabour, appliedOverhead, totalCost] = costs;
  const unitCost = status === "inProcess" ? null : "350.00";
  return {
    job,
    status,
    units,
    directMaterials,
    directLabour,
    appliedOverhead,
    totalCost,
    unitCost,
  };
};

export const jobPreview = (extra: Extra) => ({
  status: "ok",
  figures: {
    predeterminedRate: "10.0000",
    jobs: [
      costedJob("J1", "sold", "10", ["2000.00", "1000.00", "500.00", "3500.00"]),
      costedJob("J2", "finished", "5", ["1500.00", "800.00", "400.00", "2700.00"]),
      costedJob("J3", "inProcess", "4", ["600.00", "300.00", "200.00", "1100.00"]),
    ],
    totals: {
      ...{ directMaterials: "4100.00", directLabour: "2100.00" },
      ...{ appliedOverhead: "1100.00", totalCost: "7300.00" },
    },
    ...{ workInProcess: "1100.00", finishedGoods: "2700.00", costOfGoodsSold: "3500.00" },
    ...{ actualOverhead: "1150.00", overheadDifference: "50.00", differenceEffect: "under" },
    adjustedCostOfGoodsSold: "3550.00",
  },
  lines: [
    line("workInProcess", "1410", "1100.00", "0.00"),
    line("finishedGoods", "1420", "2700.00", "0.00"),
    line("costOfGoodsSold", "5401", "3550.00", "0.00"),
    line("rawMaterials", "1403", "0.00", "4100.00"),
    line("labour", "2211", "0.00", "2100.00"),
    line("overhead", "5101", "0.00", "1150.00"),
  ],
  fingerprint,
  ...extra,
});
