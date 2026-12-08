-- GL-COST-01 (D1049 ⑤; D1043 ③): cost posting runs, their line snapshots and their journals.
-- Append-only; no backfill (existing companies have no runs); no existing table is changed.
-- Rollback: migrations only go forward and there is no reverse script. To roll back, restore the
-- 035 snapshot taken with `backup` before the upgrade, using the previous release's `restore`
-- (maintenance procedure in the infra README). The previous release refuses a database at 036, so
-- dropping these three tables is not a rollback.
CREATE TABLE costing_posting_runs (
  company_id TEXT NOT NULL, run_id TEXT NOT NULL,
  source_type TEXT NOT NULL CHECK(source_type IN ('jobCosting','processCosting','activityCosting')),
  source_ref TEXT NOT NULL CHECK(length(source_ref) BETWEEN 1 AND 40),
  period TEXT NOT NULL CHECK(length(period)=7),
  accounting_date TEXT NOT NULL CHECK(length(accounting_date)=10 AND substr(accounting_date,1,7)=period),
  inputs_json TEXT NOT NULL,
  accounts_json TEXT NOT NULL,
  command_key TEXT NOT NULL CHECK(length(command_key)=64),
  recorded_at TEXT NOT NULL,
  PRIMARY KEY(company_id,run_id),
  UNIQUE(company_id,source_type,source_ref,period),
  FOREIGN KEY(company_id) REFERENCES ledger_companies(company_id)
);
CREATE TABLE costing_posting_lines (
  company_id TEXT NOT NULL, run_id TEXT NOT NULL, line_no INTEGER NOT NULL CHECK(line_no>=1),
  role TEXT NOT NULL CHECK(length(role) BETWEEN 1 AND 40),
  account TEXT NOT NULL,
  debit_minor INTEGER NOT NULL CHECK(debit_minor>=0),
  credit_minor INTEGER NOT NULL CHECK(credit_minor>=0),
  dimensions_json TEXT NOT NULL,
  CHECK((debit_minor=0) <> (credit_minor=0)),
  PRIMARY KEY(company_id,run_id,line_no),
  FOREIGN KEY(company_id,run_id) REFERENCES costing_posting_runs(company_id,run_id)
) WITHOUT ROWID;
CREATE TABLE costing_posting_journals (
  company_id TEXT NOT NULL, run_id TEXT NOT NULL, journal_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('posting','reversal')),
  command_key TEXT NOT NULL CHECK(length(command_key)=64),
  PRIMARY KEY(company_id,run_id,role),
  UNIQUE(company_id,journal_id),
  FOREIGN KEY(company_id,run_id) REFERENCES costing_posting_runs(company_id,run_id),
  FOREIGN KEY(company_id,journal_id) REFERENCES journal_entries(company_id,id)
) WITHOUT ROWID;
CREATE INDEX costing_posting_runs_date ON costing_posting_runs(company_id,accounting_date DESC,run_id DESC);
CREATE TRIGGER costing_posting_runs_no_update BEFORE UPDATE ON costing_posting_runs BEGIN SELECT RAISE(ABORT,'immutable costing posting'); END;
CREATE TRIGGER costing_posting_runs_no_delete BEFORE DELETE ON costing_posting_runs BEGIN SELECT RAISE(ABORT,'immutable costing posting'); END;
CREATE TRIGGER costing_posting_lines_no_update BEFORE UPDATE ON costing_posting_lines BEGIN SELECT RAISE(ABORT,'immutable costing posting'); END;
CREATE TRIGGER costing_posting_lines_no_delete BEFORE DELETE ON costing_posting_lines BEGIN SELECT RAISE(ABORT,'immutable costing posting'); END;
CREATE TRIGGER costing_posting_journals_no_update BEFORE UPDATE ON costing_posting_journals BEGIN SELECT RAISE(ABORT,'immutable costing posting'); END;
CREATE TRIGGER costing_posting_journals_no_delete BEFORE DELETE ON costing_posting_journals BEGIN SELECT RAISE(ABORT,'immutable costing posting'); END;
