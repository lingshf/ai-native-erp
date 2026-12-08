import { type JournalDraft, type JournalLine, formatMinor } from "@erp/core/domain";
import type {
  CostingInvalid,
  CostingPlanMismatch,
  CostingPreviewLine,
  CostingRole,
} from "@erp/core/contracts/costing-posting";
import type { CostingAmountLine } from "./costing-posting-lines.ts";
import type { JournalPreview, JournalService, JournalTools } from "./journals.ts";
import type { CostingPostingScope } from "./costing-posting-repository.ts";

// GL-COST-01 §2a, §5: the journal drafts, planned by the unchanged planner under module JOBCOST.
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

export function postingDraft(
  header: CostingDraftHeader,
  lines: readonly CostingAmountLine[],
  accounts: Readonly<Record<CostingRole, string>>,
): JournalDraft {
  const inputLines = lines.map((line) => ({
    account: accounts[line.role],
    debit: side(line.debit),
    credit: side(line.credit),
    dimensions: {},
    suspense: null,
  }));
  return costingDraft(header, null, inputLines);
}

export const reversalDraft = (header: CostingDraftHeader, postingJournalId: string) =>
  costingDraft(header, postingJournalId, []);

export const planDraft = (ctx: CostingPlanContext, company: string, draft: JournalDraft) =>
  ctx.journals.adapter("JOBCOST").plan(ctx.repo, company, draft, []);

/** §2a: the planner may add derived dimensions, but nothing else the §2 lines do not say. */
export function planMismatch(
  preview: JournalPreview,
  lines: readonly CostingAmountLine[],
  accounts: Readonly<Record<CostingRole, string>>,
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
      line.account === accounts[wanted.role] &&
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
export async function previewLines(
  repo: CostingPostingScope,
  company: string,
  preview: JournalPreview,
  roles: readonly CostingRole[],
): Promise<CostingPreviewLine[]> {
  const planned = preview.plan.journals.flatMap((journal) => journal.lines);
  const codes = [...new Set(planned.map((line) => line.account))];
  const accounts = new Map(
    (await repo.accountsByCodes(company, codes)).map((account) => [account.code, account]),
  );
  return planned.map((line, index) => {
    const account = accounts.get(line.account);
    return {
      role: roles[index] as CostingRole,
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
