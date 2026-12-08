import type { Account, Company } from "@erp/core/domain";
import { DomainError } from "@erp/core/domain";
import type {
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
  type CostingAmountLine,
  type CostingLinesResult,
  costingLines,
} from "./costing-posting-lines.ts";
import { processPosting } from "./costing-posting-process.ts";
import { type CostingRoleAccounts, costingRolesOf } from "./costing-posting-source.ts";
import type { MasterDataRepository } from "./master-data.ts";

// GL-COST-01 §2–§3, GL-COST-02 §2–§3: everything decided before the journal planner runs. The
// preview, the confirm and the `costingPosting` interpret scope all evaluate with this one function.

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
export type CostingEvaluation = JobCostingEvaluation | ProcessCostingEvaluation;

/** What evaluation reads; a job request may omit its `sourceType`. */
export type CostingEvaluationRequest =
  | (Pick<JobCostingPostingRequest, "inputs" | "accounts"> & { readonly sourceType?: "jobCosting" })
  | Pick<ProcessCostingPostingRequest, "sourceType" | "method" | "inputs" | "accounts">;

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

/**
 * The calculator's own field rules (MA-15 or MA-8), pure: callers run it before anything
 * normalizes or hashes the inputs.
 */
export function costingInputsInvalid(
  request: CostingEvaluationRequest,
): CostingInvalid | undefined {
  const issues =
    request.sourceType === "processCosting"
      ? processCostingIssues(request.inputs)
      : jobCostingIssues(request.inputs);
  return issues.length
    ? invalid(issues.map((issue) => ({ path: "inputs" as const, ...issue })))
    : undefined;
}

/** The currency, lines and account issues together, in the GL-COST-01 order. */
async function checkedAccounts<Role extends CostingLineRole>(
  repo: MasterDataRepository,
  company: Company,
  planned: CostingLinesResult<Role>,
  accounts: CostingRoleAccounts,
  roles: readonly CostingLineRole[],
) {
  const codes = [...new Set(roles.map((role) => accounts[role] ?? ""))];
  const found = new Map(
    (await repo.accountsByCodes(company.code, codes)).map((account) => [account.code, account]),
  );
  const issues: CostingPostingIssue[] = [
    ...(company.scale === 2 ? [] : [{ path: "company", code: "currency_scale" } as const]),
    ...("issue" in planned ? [planned.issue] : []),
    ...costingAccountIssues(accounts, found, roles),
  ];
  return issues.length || "issue" in planned
    ? invalid(issues)
    : { lines: planned.lines, accounts: found };
}

/**
 * Field problems first (nothing else can be judged without figures), then for process costing a
 * method that does not apply, alone; then every other problem together.
 */
export async function evaluateCostingPosting(
  repo: MasterDataRepository,
  companyCode: string,
  request: CostingEvaluationRequest,
): Promise<CostingEvaluation | CostingInvalid> {
  const company = await requiredCostingCompany(repo, companyCode);
  const inputsInvalid = costingInputsInvalid(request);
  if (inputsInvalid) return inputsInvalid;
  if (request.sourceType === "processCosting") {
    const posting = processPosting(request.inputs, request.method);
    if ("issue" in posting) return invalid([posting.issue]);
    const roles = costingRolesOf("processCosting");
    const checked = await checkedAccounts(repo, company, posting.planned, request.accounts, roles);
    if ("status" in checked) return checked;
    const sourceType = "processCosting";
    return { status: "ok", sourceType, company, figures: posting.figures, ...checked };
  }
  const exact = jobCostingExact(request.inputs);
  const roles = costingRolesOf("jobCosting");
  const checked = await checkedAccounts(
    repo,
    company,
    costingLines(exact),
    request.accounts,
    roles,
  );
  if ("status" in checked) return checked;
  const figures = jobCostingFigures(request.inputs);
  return { status: "ok", sourceType: "jobCosting", company, exact, figures, ...checked };
}
