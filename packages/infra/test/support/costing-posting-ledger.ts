// GL-COST-01: the real-SQLite ledger shared by the cost posting HTTP and scenario tests — companies
// A and B, each with six role accounts and an INVENTORY control account — and the steps that
// preview, post and reverse over the production worker executor and HTTP API.
import { expect } from "vitest";
import { z } from "zod";
import {
  CostingPostingService,
  costingCommandKey,
  costingIds,
  costingReversalKey,
  costingRunId,
  MasterDataService,
} from "@erp/core/application";
import type {
  CostingAccounts,
  CostingPostingPreview,
  CostingPostingRequest,
  CostingReversalPreview,
  ProcessCostingAccounts,
  ProcessCostingPostingRequest,
} from "@erp/core/contracts/costing-posting";
import { type AccountInput, checkedJournalId, type Period } from "@erp/core/domain";
import { ma15JobCosting, ma8ProcessCosting } from "@erp/core/textbook";
import { journalTools } from "../../src/storage/journals.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { createSqliteStorage } from "../../src/storage/index.ts";
import type { Call } from "./fx-worker-api.ts";
import type { InventoryTestLedger } from "./inventory-ledger.ts";
import { withReadonly } from "./trade-ledger.ts";
import { changeCostingAccount, closeCostingPeriod } from "./costing-ledger-changes.ts";

export const costingCompanies = ["A", "B"] as const;
export const costingAccounts: CostingAccounts = {
  workInProcess: "1410",
  finishedGoods: "1420",
  costOfGoodsSold: "5401",
  rawMaterials: "1403",
  labour: "2211",
  overhead: "5101",
};
export const CONTROL_INVENTORY = "1310";

const general = (
  code: string,
  name: string,
  category: AccountInput["category"],
  reportGroup: AccountInput["reportGroup"],
): AccountInput => ({
  code,
  name,
  category,
  reportGroup,
  normalSide: category === "LIABILITY" ? "CREDIT" : "DEBIT",
  purpose: "general",
  controlModule: null,
  contraOf: null,
  manualAllowed: true,
  active: true,
});
const roleAccounts: readonly AccountInput[] = [
  general("1403", "原材料 / Raw materials", "ASSET", "inventory"),
  general("1410", "在产品 / Work in process", "ASSET", "inventory"),
  general("1420", "产成品 / Finished goods", "ASSET", "inventory"),
  general("5401", "主营业务成本 / Cost of goods sold", "EXPENSE", "costOfSales"),
  general("2211", "应付职工薪酬 / Wages payable", "LIABILITY", "payables"),
  general("5101", "制造费用 / Manufacturing overhead", "EXPENSE", "costOfSales"),
  {
    ...general(CONTROL_INVENTORY, "库存商品 / Merchandise", "ASSET", "inventory"),
    purpose: "control",
    controlModule: "INVENTORY",
    manualAllowed: false,
  },
];

/** Adds the six role accounts and the INVENTORY control account to `company`. */
export async function saveRoleAccounts(master: MasterDataService, company: string) {
  for (const account of roleAccounts) await master.saveAccount(company, account, 0);
}

/** Migrates `filename` and opens companies A and B for 2026 with the role accounts. */
export async function seedCostingTemplate(filename: string): Promise<void> {
  const storage = createSqliteStorage({ filename });
  try {
    await storage.migrate();
  } finally {
    await storage.close();
  }
  const store = createMasterDataStore({ filename });
  const master = new MasterDataService(store);
  try {
    for (const code of costingCompanies) {
      await master.createCompany({
        code,
        name: `Company ${code}`,
        currency: "CNY",
        scale: 2,
        year: 2026,
        closeMode: "annual",
      });
      await saveRoleAccounts(master, code);
    }
  } finally {
    await store.close();
  }
}

/** MA-15's inputs as batch JC-2026-11 on 2026-11-30 to the six role accounts. */
export const costingRequest = (changes: Partial<CostingPostingRequest> = {}) => ({
  sourceType: "jobCosting" as const,
  sourceRef: "JC-2026-11",
  accountingDate: "2026-11-30",
  inputs: ma15JobCosting.inputs,
  accounts: costingAccounts,
  ...changes,
});
/** GL-COST-02: MA-8's inputs as batch PC-2026-11, FIFO, conversion cost credited to overhead. */
export const processAccounts: ProcessCostingAccounts = {
  finishedGoods: "1420",
  workInProcess: "1410",
  rawMaterials: "1403",
  conversion: "5101",
};
export const processRequest = (
  changes: Partial<ProcessCostingPostingRequest> = {},
): ProcessCostingPostingRequest => ({
  sourceType: "processCosting",
  sourceRef: "PC-2026-11",
  accountingDate: "2026-11-30",
  method: "fifo",
  inputs: ma8ProcessCosting.inputs,
  accounts: processAccounts,
  ...changes,
});
export const costingUrl = (company: string) => `/api/v1/companies/${company}/costing-postings`;

/** The ids §5 derives for a request's posting in `company`, computed apart from the service. */
export function derivedPosting(company: string, request: CostingPostingRequest) {
  const commandKey = costingCommandKey(journalTools.hash, request);
  return {
    commandKey,
    runId: costingRunId(journalTools.hash, company, commandKey),
    ...costingIds(journalTools.hash, company, commandKey, "posting"),
  };
}

/** The reversal journal id and receipt key §5 derives for reversing `runId` on `accountingDate`. */
export const derivedReversal = (company: string, runId: string, accountingDate: string) =>
  costingIds(
    journalTools.hash,
    company,
    costingReversalKey(journalTools.hash, runId, accountingDate),
    "reversal",
  );

/** Preview and confirm over HTTP; `call` is a caller from `overApi`. */
export function costingHttp(call: Call, company: string) {
  const url = costingUrl(company);
  async function preview(request: CostingPostingRequest) {
    const reply = await call("POST", `${url}/preview`, request);
    expect(reply.status, JSON.stringify(reply.body)).toBe(200);
    return reply.body as CostingPostingPreview;
  }
  async function post(request: CostingPostingRequest) {
    const { fingerprint } = await preview(request);
    return call("POST", url, { ...request, fingerprint });
  }
  async function previewReversal(runId: string, accountingDate: string) {
    const reply = await call("POST", `${url}/${runId}/reversal/preview`, { accountingDate });
    expect(reply.status, JSON.stringify(reply.body)).toBe(200);
    return reply.body as CostingReversalPreview;
  }
  async function reverse(runId: string, accountingDate: string) {
    const shown = await previewReversal(runId, accountingDate);
    const fingerprint = shown.status === "ok" ? shown.fingerprint : "0".repeat(64);
    return call("POST", `${url}/${runId}/reversal`, { accountingDate, fingerprint });
  }
  return { url, preview, post, previewReversal, reverse };
}

/** A derived journal id keeps the journal contract and reads back as a `module` journal. */
export async function expectCostingJournal(
  call: Call,
  company: string,
  journalId: string,
  sourceRef: string,
  module: "JOBCOST" | "PROCCOST" | "ABCCOST" = "JOBCOST",
) {
  expect(() => checkedJournalId(journalId)).not.toThrow();
  expect(z.uuidv4().safeParse(journalId).success).toBe(true);
  const detail = await call("GET", `/api/v1/journals/${journalId}?company=${company}`);
  expect(detail.status, JSON.stringify(detail.body)).toBe(200);
  expect(detail.body).toMatchObject({ entry: { id: journalId, module, sourceRef } });
}

/**
 * The ledger changes of {@link costingLedgerSteps} made over HTTP, so a test can keep one
 * `overApi` session (each session pays a worker cold start; FLAKY-06).
 */
export function costingLedgerHttp(call: Call) {
  async function ok(method: "GET" | "POST" | "PUT", url: string, body?: unknown) {
    const reply = await call(method, url, body);
    expect(reply.status, JSON.stringify(reply.body)).toBe(200);
    return reply.body as Record<string, unknown>;
  }
  /** Closes every month of 2026 up to and including `month`, in order. */
  async function closePeriod(company: string, month: string) {
    const periods = await ok("GET", `/api/v1/periods?company=${company}&limit=12`);
    const due = (periods.items as Period[]).filter((period) => period.month <= month);
    for (const { month: each, revision } of due) {
      const command = { company, revision, commandId: journalTools.id() };
      const { fingerprint } = await ok("POST", `/api/v1/periods/${each}/close-preview`, command);
      await ok("POST", `/api/v1/periods/${each}/close`, {
        ...command,
        fingerprint,
        confirmation: "CLOSE",
      });
    }
  }
  /** Saves account `code` of `company` with `patch` applied, at its current revision. */
  async function changeAccount(company: string, code: string, patch: Partial<AccountInput>) {
    const { builtin: _, ...account } = await ok(
      "GET",
      `/api/v1/accounts/${code}?company=${company}`,
    );
    await ok("PUT", "/api/v1/accounts", { ...account, ...patch, company });
  }
  return { closePeriod, changeAccount };
}

/** Ledger changes and row counts made in-process, between `overApi` sessions. */
export function costingLedgerSteps(env: InventoryTestLedger) {
  const master = () => new MasterDataService(env.store);
  const service = () => new CostingPostingService(env.store, env.ledger.journals, journalTools);
  const changeAccount = (company: string, code: string, patch: Partial<AccountInput>) =>
    changeCostingAccount(env.store, company, code, patch);
  const closePeriod = (company: string, month: string) =>
    closeCostingPeriod(env.store, company, month);
  async function postInProcess(company: string, request: CostingPostingRequest) {
    const shown = await service().preview(company, request);
    if (shown.status !== "ok") throw new Error(JSON.stringify(shown));
    return service().confirm(company, { ...request, fingerprint: shown.fingerprint });
  }
  const counts = () =>
    withReadonly(env.ledger.filename, (raw) =>
      Object.fromEntries(
        [
          "costing_posting_runs",
          "costing_posting_lines",
          "costing_posting_journals",
          "journal_entries",
          "receipts",
        ].map((table) => [table, raw.prepare(`SELECT count(*) FROM ${table}`).pluck().get()]),
      ),
    );
  return { master, service, changeAccount, closePeriod, postInProcess, counts };
}
