import type { Account, Company } from "@erp/core/domain";
import { DomainError } from "@erp/core/domain";
import {
  type CostingInvalid,
  type CostingPostingIssue,
  type CostingPostingRequest,
  costingRoles,
} from "@erp/core/contracts/costing-posting";
import {
  type ExactJobCosting,
  type JobCostingFigures,
  jobCostingExact,
  jobCostingFigures,
  jobCostingIssues,
} from "@erp/core/contracts/job-costing";
import { costingAccountIssues } from "./costing-posting-accounts.ts";
import { type CostingAmountLine, costingLines } from "./costing-posting-lines.ts";
import type { MasterDataRepository } from "./master-data.ts";

// GL-COST-01 §2–§3: everything decided before the journal planner runs. The preview, the confirm
// and the `costingPosting` interpret scope all evaluate with this one function.

export interface CostingEvaluation {
  readonly status: "ok";
  readonly company: Company;
  readonly exact: ExactJobCosting;
  readonly figures: JobCostingFigures;
  readonly lines: readonly CostingAmountLine[];
  /** The six chosen accounts by code, each found, active and fit for its role. */
  readonly accounts: ReadonlyMap<string, Account>;
}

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

/** MA-15's own field rules, pure: callers run it before anything normalizes or hashes the inputs. */
export function costingInputsInvalid(
  inputs: CostingPostingRequest["inputs"],
): CostingInvalid | undefined {
  const issues = jobCostingIssues(inputs);
  return issues.length
    ? invalid(issues.map((issue) => ({ path: "inputs" as const, ...issue })))
    : undefined;
}

/** MA-15's field problems first (nothing else can be judged without figures), then every other one. */
export async function evaluateCostingPosting(
  repo: MasterDataRepository,
  companyCode: string,
  request: Pick<CostingPostingRequest, "inputs" | "accounts">,
): Promise<CostingEvaluation | CostingInvalid> {
  const company = await requiredCostingCompany(repo, companyCode);
  const inputsInvalid = costingInputsInvalid(request.inputs);
  if (inputsInvalid) return inputsInvalid;
  const exact = jobCostingExact(request.inputs);
  const planned = costingLines(exact);
  const codes = [...new Set(costingRoles.map((role) => request.accounts[role]))];
  const found = new Map(
    (await repo.accountsByCodes(company.code, codes)).map((account) => [account.code, account]),
  );
  const issues: CostingPostingIssue[] = [
    ...(company.scale === 2 ? [] : [{ path: "company", code: "currency_scale" } as const]),
    ...("issue" in planned ? [planned.issue] : []),
    ...costingAccountIssues(request.accounts, found),
  ];
  if (issues.length || "issue" in planned) return invalid(issues);
  const figures = jobCostingFigures(request.inputs);
  return { status: "ok", company, exact, figures, lines: planned.lines, accounts: found };
}
