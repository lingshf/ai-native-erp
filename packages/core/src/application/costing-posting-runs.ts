import { DomainError, formatMinor } from "@erp/core/domain";
import {
  type ActivityCostingRunDetail,
  COSTING_PAGE_SIZE,
  type CostingPostingRunDetail,
  type CostingPostingRunPage,
  type CostingPostingRunSummary,
  type JobCostingRunDetail,
  type ProcessCostingRunDetail,
} from "@erp/core/contracts/costing-posting";
import { costingRunIdSchema } from "@erp/core/contracts/costing-posting-schema";
import { jobCostingFigures } from "@erp/core/contracts/job-costing";
import { activityOfLines, activityPosting } from "./costing-posting-activity.ts";
import { checkedShape } from "./costing-posting-command.ts";
import { requiredCostingCompany } from "./costing-posting-evaluate.ts";
import { processPosting } from "./costing-posting-process.ts";
import type { CostingPostingStoredRun, CostingRunsAfter } from "./costing-posting-repository.ts";
import type { CostingPostingScope } from "./costing-posting-repository.ts";

// GL-COST-01 §5: the run list, newest accounting date first, then run id descending. The cursor
// names the last row shown, so runs on one day page through without gaps or repeats.

const DAY = /^\d{4}-\d{2}-\d{2}$/u;

/** The opaque cursor: the hex of "<accounting date>|<run id>", both ASCII. */
export const encodeCostingCursor = (after: CostingRunsAfter) =>
  [...`${after.accountingDate}|${after.runId}`]
    .map((char) => char.charCodeAt(0).toString(16).padStart(2, "0"))
    .join("");

export function decodeCostingCursor(cursor: string): CostingRunsAfter {
  const pairs = /^(?:[0-9a-f]{2})+$/u.test(cursor) ? (cursor.match(/../gu) ?? []) : [];
  const text = String.fromCharCode(...pairs.map((pair) => Number.parseInt(pair, 16)));
  const [accountingDate = "", runId = "", ...rest] = text.split("|");
  if (rest.length || !DAY.test(accountingDate) || !costingRunIdSchema.safeParse(runId).success)
    throw new DomainError("INVALID_INPUT");
  return { accountingDate, runId };
}

const journalOf = (run: CostingPostingStoredRun, role: "posting" | "reversal") =>
  run.journals.find((journal) => journal.role === role)?.journalId ?? null;

function runSummary(run: CostingPostingStoredRun): CostingPostingRunSummary {
  const { runId, sourceType, sourceRef, period, accountingDate, recordedAt } = run;
  const postingJournalId = journalOf(run, "posting");
  if (!postingJournalId) throw new Error("costing run without its posting journal");
  const reversalJournalId = journalOf(run, "reversal");
  return {
    runId,
    sourceType,
    sourceRef,
    period,
    accountingDate,
    postingJournalId,
    reversalJournalId,
    recordedAt,
  };
}

export async function costingRunsPage(
  repo: CostingPostingScope,
  company: string,
  cursor: string | undefined,
): Promise<CostingPostingRunPage> {
  await requiredCostingCompany(repo, company);
  const after = cursor === undefined ? null : decodeCostingCursor(cursor);
  const rows = await repo.costingPostingRunsPage(company, after, COSTING_PAGE_SIZE + 1);
  const items = rows.slice(0, COSTING_PAGE_SIZE).map(runSummary);
  const last = items.at(-1);
  const nextCursor = rows.length > COSTING_PAGE_SIZE && last ? encodeCostingCursor(last) : null;
  return { items, nextCursor };
}

export async function costingRunDetail(
  repo: CostingPostingScope,
  company: string,
  runId: string,
): Promise<CostingPostingRunDetail> {
  checkedShape(costingRunIdSchema, runId);
  await requiredCostingCompany(repo, company);
  const run = await repo.costingPostingRun(company, runId);
  if (!run) throw new DomainError("NOT_FOUND");
  const lines = (await repo.costingPostingLines(company, runId)).map((line) => ({
    lineNo: line.lineNo,
    role: line.role,
    account: line.account,
    debit: formatMinor(line.debitMinor, 2),
    credit: formatMinor(line.creditMinor, 2),
    dimensions: line.dimensions,
  }));
  const summary = runSummary(run);
  if (run.sourceType === "jobCosting") {
    const { inputs, accounts } = run;
    const jobLines = lines as JobCostingRunDetail["lines"];
    const figures = jobCostingFigures(inputs);
    return { ...summary, sourceType: "jobCosting", inputs, accounts, figures, lines: jobLines };
  }
  if (run.sourceType === "activityCosting") {
    const { inputs, accounts } = run;
    const activities = activityOfLines(inputs);
    const activityLines = lines.map((line, index) => ({
      ...line,
      activity: activities[index] ?? null,
    })) as ActivityCostingRunDetail["lines"];
    const { figures } = activityPosting(inputs, accounts);
    const sourceType = "activityCosting";
    return { ...summary, sourceType, inputs, accounts, figures, lines: activityLines };
  }
  const { method, inputs, accounts } = run;
  const posting = processPosting(inputs, method);
  if ("issue" in posting) throw new Error("process costing run whose method does not apply");
  const processLines = lines as ProcessCostingRunDetail["lines"];
  const sourceType = "processCosting";
  const figures = posting.figures;
  return { ...summary, sourceType, method, inputs, accounts, figures, lines: processLines };
}
