// GL-COST-01 §6: the cost posting rows of migration 036. All three tables are append-only.
// GL-COST-02 §6: a process run stores `{ method, inputs }` in `inputs_json`; job runs are unchanged.
// GL-COST-03 §5: an activity run stores `{ inputs }`, and `{ workInProcess, pools }` as its accounts.
import type {
  CostingPostingJournalRow,
  CostingPostingRepository,
  CostingPostingRows,
  CostingPostingStoredRun,
  CostingRunsAfter,
  CostingSnapshotRow,
} from "@erp/core/application";
import type { ActivityCostingInputs } from "@erp/core/contracts/activity-costing";
import { type CostingLineRole, processCostingMethods } from "@erp/core/contracts/costing-posting";
import { writer } from "./fx-amounts.ts";
import type { Connection, Row } from "./types.ts";

type Db = Pick<Connection, "query">;

const runSelect = `SELECT r.run_id,r.source_type,r.source_ref,r.period,r.accounting_date,r.inputs_json,
    r.accounts_json,r.command_key,r.recorded_at,
    (SELECT json_group_array(json_object('role',j.role,'journalId',j.journal_id,'commandKey',j.command_key))
      FROM (SELECT * FROM costing_posting_journals j WHERE j.company_id=r.company_id AND j.run_id=r.run_id
        ORDER BY j.role='reversal') j) journals
  FROM costing_posting_runs r WHERE r.company_id=?`;

const malformed = (row: Row) => new Error(`malformed costing run ${String(row.run_id)}`);

/** An activity run: its inputs, and one pool account per activity. */
function activityView(row: Row, stored: { inputs?: ActivityCostingInputs }, accounts: unknown) {
  const { inputs } = stored ?? {};
  const { workInProcess, pools } = (accounts ?? {}) as { workInProcess?: unknown; pools?: unknown };
  const activities: unknown = inputs?.activities;
  if (
    !inputs ||
    typeof workInProcess !== "string" ||
    !Array.isArray(pools) ||
    !Array.isArray(activities) ||
    pools.length !== activities.length
  )
    throw malformed(row);
  const sourceType = "activityCosting";
  return { sourceType, inputs, accounts: { workInProcess, pools: pools.map(String) } } as const;
}

/** The source-specific columns: a process run's method sits beside its inputs. */
function sourceView(row: Row) {
  const sourceType = String(row.source_type);
  const stored = JSON.parse(String(row.inputs_json));
  const accounts = JSON.parse(String(row.accounts_json));
  if (sourceType === "jobCosting") return { sourceType, inputs: stored, accounts } as const;
  if (sourceType === "activityCosting") return activityView(row, stored, accounts);
  const { method, inputs } = stored ?? {};
  if (sourceType !== "processCosting" || !processCostingMethods.includes(method) || !inputs)
    throw malformed(row);
  return { sourceType, method, inputs, accounts } as const;
}

function runView(row: Row): CostingPostingStoredRun {
  return {
    runId: String(row.run_id),
    ...sourceView(row),
    sourceRef: String(row.source_ref),
    period: String(row.period),
    accountingDate: String(row.accounting_date),
    commandKey: String(row.command_key),
    recordedAt: String(row.recorded_at),
    journals: JSON.parse(String(row.journals)) as CostingPostingJournalRow[],
  };
}

async function runsPage(db: Db, company: string, after: CostingRunsAfter | null, limit: number) {
  const rows = after
    ? await db.query(
        `${runSelect} AND (r.accounting_date,r.run_id)<(?,?)
          ORDER BY r.accounting_date DESC,r.run_id DESC LIMIT ?`,
        [company, after.accountingDate, after.runId, limit],
      )
    : await db.query(`${runSelect} ORDER BY r.accounting_date DESC,r.run_id DESC LIMIT ?`, [
        company,
        limit,
      ]);
  return rows.map(runView);
}

async function snapshot(db: Db, company: string, runId: string): Promise<CostingSnapshotRow[]> {
  const rows = await db.query(
    `SELECT line_no,role,account,debit_minor,credit_minor,dimensions_json FROM costing_posting_lines
      WHERE company_id=? AND run_id=? ORDER BY line_no`,
    [company, runId],
  );
  return rows.map((row) => ({
    lineNo: Number(row.line_no),
    role: String(row.role) as CostingLineRole,
    account: String(row.account),
    debitMinor: Number(row.debit_minor),
    creditMinor: Number(row.credit_minor),
    dimensions: JSON.parse(String(row.dimensions_json)),
  }));
}

type StoredLine = Omit<CostingSnapshotRow, "dimensions"> & {
  runId: string;
  dimensionsJson: string;
};
const insertLines = writer<StoredLine>("costing_posting_lines", [
  "runId",
  "lineNo",
  "role",
  "account",
  "debitMinor",
  "creditMinor",
  "dimensionsJson",
]);
const insertJournal = writer<CostingPostingJournalRow & { runId: string }>(
  "costing_posting_journals",
  ["runId", "journalId", "role", "commandKey"],
);

function storedInputs(run: CostingPostingRows["run"]) {
  if (run.sourceType === "jobCosting") return run.inputs;
  if (run.sourceType === "activityCosting") return { inputs: run.inputs };
  return { method: run.method, inputs: run.inputs };
}

async function insertCostingPosting(
  db: Db,
  company: string,
  { run, lines, journalId }: CostingPostingRows,
) {
  const { runId } = run;
  await db.query(
    `INSERT INTO costing_posting_runs(company_id,run_id,source_type,source_ref,period,accounting_date,
      inputs_json,accounts_json,command_key,recorded_at) VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [
      company,
      runId,
      run.sourceType,
      run.sourceRef,
      run.period,
      run.accountingDate,
      JSON.stringify(storedInputs(run)),
      JSON.stringify(run.accounts),
      run.commandKey,
      run.recordedAt,
    ],
  );
  const stored = lines.map(({ dimensions, ...line }) => ({
    ...line,
    runId,
    dimensionsJson: JSON.stringify(dimensions),
  }));
  await insertLines(db, company, stored);
  await insertJournal(db, company, [
    { runId, journalId, role: "posting", commandKey: run.commandKey },
  ]);
}

export function costingPostingRepository(db: Db): CostingPostingRepository {
  const one = async (sql: string, values: (string | number)[]) => {
    const [row] = await db.query(sql, values);
    return row === undefined ? null : runView(row);
  };
  return {
    costingPostingRunByKey: (company, sourceType, sourceRef, period) =>
      one(`${runSelect} AND r.source_type=? AND r.source_ref=? AND r.period=?`, [
        company,
        sourceType,
        sourceRef,
        period,
      ]),
    costingPostingRun: (company, runId) => one(`${runSelect} AND r.run_id=?`, [company, runId]),
    costingPostingLines: (company, runId) => snapshot(db, company, runId),
    costingPostingRunsPage: (company, after, limit) => runsPage(db, company, after, limit),
    insertCostingPosting: (company, rows) => insertCostingPosting(db, company, rows),
    insertCostingReversal: (company, runId, journalId, commandKey) =>
      insertJournal(db, company, [{ runId, journalId, role: "reversal", commandKey }]),
    costingReceiptKeyTaken: async (key) =>
      (await db.query("SELECT 1 FROM receipts WHERE idempotency_key=?", [key])).length > 0,
  };
}
