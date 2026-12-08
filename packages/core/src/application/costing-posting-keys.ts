import { formatMinor } from "@erp/core/domain";
import type { ActivityCostingInputs } from "@erp/core/contracts/activity-costing";
import type {
  ActivityCostingPostingRequest,
  CostingPostingRequest,
  CostingSourceType,
  ProcessCostingPostingRequest,
} from "@erp/core/contracts/costing-posting";
import { costingRoles, processCostingRoles } from "@erp/core/contracts/costing-posting";
import { hundredths, type JobCostingInputs } from "@erp/core/contracts/job-costing";
import {
  type ProcessCostingField,
  type ProcessCostingInputs,
  processCostingFields,
} from "@erp/core/contracts/process-costing";
import { costingModule } from "./costing-posting-source.ts";
import type { JournalTools } from "./journals.ts";

// GL-COST-01 §5: the command keys and every id derived from them. Nothing here reads the ledger,
// so the same request always yields the same keys and ids, in preview and in confirm alike.

type Hash = JournalTools["hash"];

/** Whole hundredths as a plain two-place decimal: "080000.5" → "80000.50" (inputs are in safe range). */
const twoPlaces = (value: string) => formatMinor(Number(hundredths(value)), 2);

/** The MA-15 inputs in canonical text and fixed key order; jobs keep their order. Inputs must be valid. */
export function normalizedCostingInputs(inputs: JobCostingInputs): JobCostingInputs {
  return {
    budgetedOverhead: twoPlaces(inputs.budgetedOverhead),
    budgetedLabourHours: twoPlaces(inputs.budgetedLabourHours),
    actualOverhead: twoPlaces(inputs.actualOverhead),
    jobs: inputs.jobs.map((job) => ({
      status: job.status,
      units: BigInt(job.units).toString(),
      directMaterials: twoPlaces(job.directMaterials),
      directLabour: twoPlaces(job.directLabour),
      labourHours: twoPlaces(job.labourHours),
    })),
  };
}

const moneyFields: ReadonlySet<ProcessCostingField> = new Set([
  "openingMaterials",
  "openingConversion",
  "currentMaterials",
  "currentConversion",
]);
/** Units and percents without trailing fractional zeros or a bare point: "40.50" → "40.5". */
const plainNumber = (value: string) =>
  value.includes(".") ? value.replace(/0+$/u, "").replace(/\.$/u, "") : value;

/** GL-COST-02 §5: the MA-8 inputs in canonical text and `processCostingFields` order. */
export function normalizedProcessInputs(inputs: ProcessCostingInputs): ProcessCostingInputs {
  const entries = processCostingFields.map((field) => {
    const value = inputs[field];
    return [field, moneyFields.has(field) ? twoPlaces(value) : plainNumber(value)] as const;
  });
  return Object.fromEntries(entries) as ProcessCostingInputs;
}

/**
 * GL-COST-03 §5: the MA-7 inputs with names and drivers trimmed, amounts at two places and
 * quantities plain, in fixed key order; rows keep their order. Inputs must be valid.
 */
export function normalizedActivityInputs(inputs: ActivityCostingInputs): ActivityCostingInputs {
  return {
    products: inputs.products.map((product) => ({
      name: product.name.trim(),
      units: plainNumber(product.units),
      unitDirectCost: twoPlaces(product.unitDirectCost),
      laborHours: plainNumber(product.laborHours),
    })),
    activities: inputs.activities.map((activity) => ({
      name: activity.name.trim(),
      cost: twoPlaces(activity.cost),
      driver: activity.driver.trim(),
      usage: activity.usage.map(plainNumber),
    })),
  };
}

/**
 * A v4-shaped id named by a hash: its first 32 hex digits as 8-4-4-4-12, with the version digit
 * set to 4 and the variant digit folded into 8–b, so it passes `checkedJournalId` and `z.uuidv4()`.
 */
export function v4shape(hex: string): string {
  const digits = hex.slice(0, 32).split("");
  digits[12] = "4";
  digits[16] = (8 + (Number.parseInt(digits[16] ?? "0", 16) % 4)).toString(16);
  const text = digits.join("");
  const at = [0, 8, 12, 16, 20, 32];
  return at
    .slice(1)
    .map((end, index) => text.slice(at[index], end))
    .join("-");
}

/** GL-COST-02 §5: the process command adds its method; the roles are its own four. */
function processCommandKey(hash: Hash, request: ProcessCostingPostingRequest): string {
  const { sourceType, sourceRef, accountingDate, method, inputs, accounts } = request;
  return hash([
    "costing-posting-command-v1",
    sourceType,
    sourceRef,
    accountingDate,
    method,
    normalizedProcessInputs(inputs),
    processCostingRoles.map((role) => [role, accounts[role]]),
  ]);
}

/** GL-COST-03 §5: the accounts are work in process, then each activity's pool in order. */
function activityCommandKey(hash: Hash, request: ActivityCostingPostingRequest): string {
  const { sourceType, sourceRef, accountingDate, inputs, accounts } = request;
  return hash([
    "costing-posting-command-v1",
    sourceType,
    sourceRef,
    accountingDate,
    normalizedActivityInputs(inputs),
    [accounts.workInProcess, ...accounts.pools],
  ]);
}

/** The posting command: the request itself, never any ledger state (§5). */
export function costingCommandKey(hash: Hash, request: CostingPostingRequest): string {
  if (request.sourceType === "processCosting") return processCommandKey(hash, request);
  if (request.sourceType === "activityCosting") return activityCommandKey(hash, request);
  const { sourceType, sourceRef, accountingDate, inputs, accounts } = request;
  return hash([
    "costing-posting-command-v1",
    sourceType,
    sourceRef,
    accountingDate,
    normalizedCostingInputs(inputs),
    costingRoles.map((role) => [role, accounts[role]]),
  ]);
}

export const costingReversalKey = (hash: Hash, runId: string, accountingDate: string) =>
  hash(["costing-reversal-command-v1", runId, accountingDate]);

export type CostingJournalRole = "posting" | "reversal";

/** The ids a command writes under, each named by company, command and journal role (§5). */
export function costingIds(hash: Hash, company: string, key: string, role: CostingJournalRole) {
  return {
    journalId: v4shape(hash(["costing-journal-id-v1", company, key, role])),
    receiptKey: v4shape(hash(["costing-receipt-key-v1", company, key, role])),
  };
}

export const costingRunId = (hash: Hash, company: string, commandKey: string) =>
  v4shape(hash(["costing-run-id-v1", company, commandKey]));

export const costingSourceRef = (
  sourceType: CostingSourceType,
  runId: string,
  role: CostingJournalRole,
) => `${costingModule(sourceType)}:${runId}:${role}`;

/** The preview fingerprint: the command plus the planner's own fingerprint of the ledger state. */
export const costingPreviewFingerprint = (hash: Hash, key: string, planFingerprint: string) =>
  hash(["costing-posting-preview-v1", key, planFingerprint]);
