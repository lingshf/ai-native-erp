import { type JournalDraft, type JournalLine, formatMinor } from "@erp/core/domain";
import type {
  CostingInvalid,
  CostingPlanMismatch,
  CostingLineRole,
  CostingPreviewLine,
} from "@erp/core/contracts/costing-posting";
import type { CostingAmountLine } from "./costing-posting-lines.ts";
import type { CostingModule, CostingRoleAccounts } from "./costing-posting-source.ts";
import type { JournalPreview, JournalService, JournalTools } from "./journals.ts";
import type { CostingPostingScope } from "./costing-posting-repository.ts";

// GL-COST-01 §2a, §5: the journal drafts, planned by the unchanged planner under the source type's
// module (JOBCOST, PROCCOST or ABCCOST, GL-COST-02 §4). A line names its account by its role, or
// itself when many lines share a role (GL-COST-03 activity pools).
// Every header field is derived from the command, so a preview and its confirm plan the same draft.

export interface CostingPlanContext {
  readonly repo: CostingPostingScope;
  readonly journals: JournalService;
  readonly tools: JournalTools;
}
export interface CostingDraftHeader {
  readonly id: string;
  readonly sourceRef: string;
  readonly date: string;
  readonly memo: string;
}

const side = (minor: bigint) => (minor === 0n ? "" : formatMinor(Number(minor), 2));

function costingDraft(
  header: CostingDraftHeader,
  originalId: string | null,
  lines: JournalDraft["lines"],
): JournalDraft {
  const { id, sourceRef, date, memo } = header;
  return {
    ...{ id, revision: 0, sourceRef, date, documentDate: date, taxDate: date, memo },
    kind: "normal",
    operation: originalId ? "reverse" : "journal",
    originalId,
    headerDimensions: {},
    lines,
  };
}

function lineAccount(accounts: CostingRoleAccounts, line: CostingAmountLine): string {
  const code = line.account ?? accounts[line.role];
  if (code === undefined) throw new Error(`costing posting without an account for ${line.role}`);
  return code;
}

export function postingDraft(
  header: CostingDraftHeader,
  lines: readonly CostingAmountLine[],
  accounts: CostingRoleAccounts,
): JournalDraft {
  const inputLines = lines.map((line) => ({
    account: lineAccount(accounts, line),
    debit: side(line.debit),
    credit: side(line.credit),
    dimensions: {},
    suspense: null,
  }));
  return costingDraft(header, null, inputLines);
}

export const reversalDraft = (header: CostingDraftHeader, postingJournalId: string) =>
  costingDraft(header, postingJournalId, []);

export const planDraft = (
  ctx: CostingPlanContext,
  company: string,
  draft: JournalDraft,
  module: CostingModule,
) => ctx.journals.adapter(module).plan(ctx.repo, company, draft, []);

/** §2a: the planner may add derived dimensions, but nothing else the §2 lines do not say. */
export function planMismatch(
  preview: JournalPreview,
  lines: readonly CostingAmountLine[],
  accounts: CostingRoleAccounts,
): CostingPlanMismatch | undefined {
  const { journals } = preview.plan;
  if (journals.length !== 1) return "journals";
  const planned = journals[0]?.lines ?? [];
  if (planned.some((line) => line.role === "balance")) return "balance";
  const same = (line: JournalLine, index: number) => {
    const wanted = lines[index];
    return (
      wanted !== undefined &&
      line.role === "business" &&
      line.account === (wanted.account ?? accounts[wanted.role]) &&
      BigInt(line.debit) === wanted.debit &&
      BigInt(line.credit) === wanted.credit
    );
  };
  return planned.length === lines.length && planned.every(same) ? undefined : "lines";
}

export const mismatchInvalid = (reason: CostingPlanMismatch): CostingInvalid => ({
  status: "invalid",
  issues: [{ path: "plan", code: "plan_mismatch", reason }],
});

/** The planned journal's lines with their account's name and kind; 
oles has one role per line (§2a). */
export async function previewLines<Role extends CostingLineRole>(
  repo: CostingPostingScope,
  company: string,
  preview: JournalPreview,
  roles: readonly Role[],
): Promise<CostingPreviewLine<Role>[]> {
  const planned = preview.plan.journals.flatMap((journal) => journal.lines);
  const codes = [...new Set(planned.map((line) => line.account))];
  const accounts = new Map(
    (await repo.accountsByCodes(company, codes)).map((account) => [account.code, account]),
  );
  return planned.map((line, index) => {
    const account = accounts.get(line.account);
    return {
      role: roles[index] as Role,
      account: line.account,
      name: account?.name ?? "",
      category: account?.category ?? "",
      reportGroup: account?.reportGroup ?? "",
      debit: formatMinor(line.debit, 2),
      credit: formatMinor(line.credit, 2),
      dimensions: line.dimensions,
    };
  });
}
