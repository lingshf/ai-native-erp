-- FX-07 (fx design §7, §13.4; D738, D749, D793): revaluation runs, their object lines and journals.
-- Append-only; no backfill (existing companies have no runs).
CREATE TABLE fx_revaluation_runs (
  company_id TEXT NOT NULL, run_id TEXT NOT NULL,
  scope TEXT NOT NULL CHECK(scope IN ('items','cash','gl')),
  revaluation_date TEXT NOT NULL CHECK(length(revaluation_date)=10),
  accounting_date TEXT NOT NULL CHECK(length(accounting_date)=10),
  boundary_sequence INTEGER NOT NULL,
  cancels TEXT,
  settings_revision INTEGER NOT NULL,
  recorded_at TEXT NOT NULL,
  CHECK(cancels IS NOT NULL OR accounting_date=revaluation_date),
  PRIMARY KEY(company_id,run_id),
  UNIQUE(company_id,cancels),
  FOREIGN KEY(company_id) REFERENCES ledger_companies(company_id),
  FOREIGN KEY(company_id,cancels) REFERENCES fx_revaluation_runs(company_id,run_id)
);
CREATE TABLE fx_revaluation_lines (
  company_id TEXT NOT NULL, run_id TEXT NOT NULL,
  object_kind TEXT NOT NULL CHECK(object_kind IN ('item','account')),
  object_id TEXT NOT NULL,
  currency TEXT NOT NULL, balance_txn_minor INTEGER NOT NULL,
  rate_type TEXT NOT NULL, valid_from TEXT NOT NULL, version INTEGER NOT NULL, rate_e8 INTEGER NOT NULL, factor INTEGER NOT NULL,
  target_acc_minor INTEGER NOT NULL, before_acc_minor INTEGER NOT NULL,
  delta_acc_minor INTEGER NOT NULL CHECK(delta_acc_minor=target_acc_minor-before_acc_minor),
  PRIMARY KEY(company_id,run_id,object_kind,object_id),
  FOREIGN KEY(company_id,run_id) REFERENCES fx_revaluation_runs(company_id,run_id)
) WITHOUT ROWID;
CREATE TABLE fx_revaluation_journals (
  company_id TEXT NOT NULL, run_id TEXT NOT NULL, journal_id TEXT NOT NULL,
  PRIMARY KEY(company_id,run_id,journal_id),
  FOREIGN KEY(company_id,run_id) REFERENCES fx_revaluation_runs(company_id,run_id),
  FOREIGN KEY(company_id,journal_id) REFERENCES journal_entries(company_id,id)
) WITHOUT ROWID;
CREATE INDEX fx_revaluation_runs_scope_date ON fx_revaluation_runs(company_id,scope,revaluation_date);
CREATE INDEX fx_revaluation_lines_object ON fx_revaluation_lines(company_id,object_kind,object_id);

CREATE TRIGGER fx_revaluation_runs_no_update BEFORE UPDATE ON fx_revaluation_runs BEGIN SELECT RAISE(ABORT,'immutable fx revaluation'); END;
CREATE TRIGGER fx_revaluation_runs_no_delete BEFORE DELETE ON fx_revaluation_runs BEGIN SELECT RAISE(ABORT,'immutable fx revaluation'); END;
CREATE TRIGGER fx_revaluation_lines_no_update BEFORE UPDATE ON fx_revaluation_lines BEGIN SELECT RAISE(ABORT,'immutable fx revaluation'); END;
CREATE TRIGGER fx_revaluation_lines_no_delete BEFORE DELETE ON fx_revaluation_lines BEGIN SELECT RAISE(ABORT,'immutable fx revaluation'); END;
CREATE TRIGGER fx_revaluation_journals_no_update BEFORE UPDATE ON fx_revaluation_journals BEGIN SELECT RAISE(ABORT,'immutable fx revaluation'); END;
CREATE TRIGGER fx_revaluation_journals_no_delete BEFORE DELETE ON fx_revaluation_journals BEGIN SELECT RAISE(ABORT,'immutable fx revaluation'); END;
