import type { ActivityGlCheck, ProcessGlCheck } from "@erp/core/contracts/costing-posting";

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
