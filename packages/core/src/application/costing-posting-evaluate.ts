import type { Account, Company } from "@erp/core/domain";
import { DomainError } from "@erp/core/domain";
import { activityCostingIssues } from "@erp/core/contracts/activity-costing";
import type {
  ActivityCostingPostingRequest,
  ActivityCostingRole,
  ActivityPostingFigures,
  CostingInvalid,
  CostingLineRole,
  CostingPostingIssue,
  CostingRole,
  JobCostingPostingRequest,
  ProcessCostingPostingRequest,
  ProcessCostingRole,
  ProcessPostingFigures,
} from "@erp/core/contracts/costing-posting";
import {
  type ExactJobCosting,
  type JobCostingFigures,
  jobCostingExact,
  jobCostingFigures,
  jobCostingIssues,
} from "@erp/core/contracts/job-costing";
import { processCostingIssues } from "@erp/core/contracts/process-costing";
import { costingAccountIssues } from "./costing-posting-accounts.ts";
import {
  type ActivityAmountLine,
  activityAccountIssues,
  activityPosting,
} from "./costing-posting-activity.ts";
import {
  type CostingAmountLine,
  type CostingLinesResult,
  costingLines,
} from "./costing-posting-lines.ts";
import { processPosting } from "./costing-posting-process.ts";
import { type CostingRoleAccounts, costingRolesOf } from "./costing-posting-source.ts";
import type { MasterDataRepository } from "./master-data.ts";

// GL-COST-01, GL-COST-02 and GL-COST-03 §2–§3: everything decided before the journal planner runs.
// The preview, the confirm and the `costingPosting` interpret scope all evaluate with this function.

interface EvaluatedPosting<Role extends CostingLineRole> {
  readonly status: "ok";
  readonly company: Company;
  readonly lines: readonly CostingAmountLine<Role>[];
  /** The chosen accounts by code, each found, active and fit for its role. */
  readonly accounts: ReadonlyMap<string, Account>;
}
export interface JobCostingEvaluation extends EvaluatedPosting<CostingRole> {
  readonly sourceType: "jobCosting";
  readonly exact: ExactJobCosting;
  readonly figures: JobCostingFigures;
}
export interface ProcessCostingEvaluation extends EvaluatedPosting<ProcessCostingRole> {
  readonly sourceType: "processCosting";
  readonly figures: ProcessPostingFigures;
}
export interface ActivityCostingEvaluation extends EvaluatedPosting<ActivityCostingRole> {
  readonly sourceType: "activityCosting";
  readonly lines: readonly ActivityAmountLine[];
  readonly figures: ActivityPostingFigures;
}
export type CostingEvaluation =
  | JobCostingEvaluation
  | ProcessCostingEvaluation
  | ActivityCostingEvaluation;

/** What evaluation reads; a job request may omit its `sourceType`. */
export type CostingEvaluationRequest =
  | (Pick<JobCostingPostingRequest, "inputs" | "accounts"> & { readonly sourceType?: "jobCosting" })
  | Pick<ProcessCostingPostingRequest, "sourceType" | "method" | "inputs" | "accounts">
  | Pick<ActivityCostingPostingRequest, "sourceType" | "inputs" | "accounts">;

export async function requiredCostingCompany(
  repo: MasterDataRepository,
  code: string,
): Promise<Company> {
  const company = await repo.company(code);
  if (!company) throw new DomainError("NOT_FOUND");
  return company;
}

const invalid = (issues: readonly CostingPostingIssue[]): CostingInvalid => ({
  status: "invalid",
  issues,
});

const inputsIssues = <Issue extends object>(issues: readonly Issue[]) =>
  issues.map((issue) => ({ path: "inputs" as const, ...issue }));

/** The calculator's own input rules for the request's source type. */
function inputIssues(request: CostingEvaluationRequest): CostingPostingIssue[] {
  if (request.sourceType === "processCosting")
    return inputsIssues(processCostingIssues(request.inputs));
  if (request.sourceType === "activityCosting")
    return inputsIssues(activityCostingIssues(request.inputs));
  return inputsIssues(jobCostingIssues(request.inputs));
}

/**
 * The calculator's own field rules (MA-15, MA-8 or MA-7), pure: callers run it before anything
 * normalizes or hashes the inputs.
 */
export function costingInputsInvalid(
  request: CostingEvaluationRequest,
): CostingInvalid | undefined {
  const issues = inputIssues(request);
  return issues.length ? invalid(issues) : undefined;
}

/** The currency, lines and account issues together, in the GL-COST-01 order. */
async function checkedAccounts<
  Role extends CostingLineRole,
  Line extends CostingAmountLine<Role> = CostingAmountLine<Role>,
>(
  repo: MasterDataRepository,
  company: Company,
  planned: CostingLinesResult<Role, Line>,
  codes: readonly string[],
  accountIssues: (found: ReadonlyMap<string, Account>) => CostingPostingIssue[],
) {
  const found = new Map(
    (await repo.accountsByCodes(company.code, [...new Set(codes)])).map((account) => [
      account.code,
      account,
    ]),
  );
  const issues: CostingPostingIssue[] = [
    ...(company.scale === 2 ? [] : [{ path: "company", code: "currency_scale" } as const]),
    ...("issue" in planned ? [planned.issue] : []),
    ...accountIssues(found),
  ];
  return issues.length || "issue" in planned
    ? invalid(issues)
    : { lines: planned.lines, accounts: found };
}

/** Accounts chosen one per role (job and process costing). */
const roleChecked = <Role extends CostingLineRole>(
  repo: MasterDataRepository,
  company: Company,
  planned: CostingLinesResult<Role>,
  accounts: CostingRoleAccounts,
  roles: readonly CostingLineRole[],
) =>
  checkedAccounts<Role>(
    repo,
    company,
    planned,
    roles.map((role) => accounts[role] ?? ""),
    (found) => costingAccountIssues(accounts, found, roles),
  );

/** GL-COST-03 §3: one pool per activity is judged alone, before any line or account. */
async function activityEvaluation(
  repo: MasterDataRepository,
  company: Company,
  { inputs, accounts }: Pick<ActivityCostingPostingRequest, "inputs" | "accounts">,
): Promise<ActivityCostingEvaluation | CostingInvalid> {
  if (accounts.pools.length !== inputs.activities.length)
    return invalid([{ path: "accounts.pools", code: "pool_count_mismatch" }]);
  const { figures, planned } = activityPosting(inputs, accounts);
  const codes = [accounts.workInProcess, ...accounts.pools];
  const checked = await checkedAccounts<ActivityCostingRole, ActivityAmountLine>(
    repo,
    company,
    planned,
    codes,
    (found) => activityAccountIssues(accounts, found),
  );
  if ("status" in checked) return checked;
  return { status: "ok", sourceType: "activityCosting", company, figures, ...checked };
}

/**
 * Field problems first (nothing else can be judged without figures), then for process costing a
 * method that does not apply, or for activity costing a pool count that does not match, alone;
 * then every other problem together.
 */
export async function evaluateCostingPosting(
  repo: MasterDataRepository,
  companyCode: string,
  request: CostingEvaluationRequest,
): Promise<CostingEvaluation | CostingInvalid> {
  const company = await requiredCostingCompany(repo, companyCode);
  const inputsInvalid = costingInputsInvalid(request);
  if (inputsInvalid) return inputsInvalid;
  if (request.sourceType === "activityCosting") return activityEvaluation(repo, company, request);
  if (request.sourceType === "processCosting") {
    const posting = processPosting(request.inputs, request.method);
    if ("issue" in posting) return invalid([posting.issue]);
    const roles = costingRolesOf("processCosting");
    const { planned } = posting;
    const checked = await roleChecked<ProcessCostingRole>(
      repo,
      company,
      planned,
      request.accounts,
      roles,
    );
    if ("status" in checked) return checked;
    const sourceType = "processCosting";
    return { status: "ok", sourceType, company, figures: posting.figures, ...checked };
  }
  const exact = jobCostingExact(request.inputs);
  const roles = costingRolesOf("jobCosting");
  const planned = costingLines(exact);
  const checked = await roleChecked<CostingRole>(repo, company, planned, request.accounts, roles);
  if ("status" in checked) return checked;
  const figures = jobCostingFigures(request.inputs);
  return { status: "ok", sourceType: "jobCosting", company, exact, figures, ...checked };
}
