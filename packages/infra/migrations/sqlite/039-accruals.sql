-- FG32-B (D1208, D1209): accrued expenses and revenue. One row per accrual, and at most one
-- settlement row when its ACCRUE accrual journal A is reversed (R, on the first day of the next
-- month) or voided (V, on A's own date). An accrual without a settlement row is pending.
-- Append-only; no backfill (existing companies have no accruals); no existing table changes.
-- Rollback: migrations only go forward and there is no reverse script. To roll back, restore the
-- 038 snapshot taken with `backup` before the upgrade, using the previous release's `restore`
-- (maintenance procedure in the infra README). The previous release refuses a database at 039, so
-- dropping these tables is not a rollback.
CREATE TABLE accruals (
  company_id TEXT NOT NULL, id TEXT NOT NULL CHECK(length(id)=36),
  kind TEXT NOT NULL CHECK(kind IN ('expense','revenue')),
  name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 80 AND name=trim(name)),
  basis TEXT NOT NULL CHECK(length(basis) BETWEEN 1 AND 200),
  amount_minor INTEGER NOT NULL CHECK(typeof(amount_minor)='integer' AND amount_minor BETWEEN 1 AND 9007199254740991),
  period TEXT NOT NULL CHECK(period GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]' AND substr(period,6,2) BETWEEN '01' AND '12'),
  accrual_date TEXT NOT NULL CHECK(accrual_date=date(period||'-01','+1 month','-1 day')),
  reversal_date TEXT NOT NULL CHECK(reversal_date=date(period||'-01','+1 month')),
  balance_account TEXT NOT NULL,
  pl_account TEXT NOT NULL,
  accrual_entry_id TEXT NOT NULL,
  command_key TEXT NOT NULL CHECK(length(command_key)=64),
  fingerprint TEXT NOT NULL CHECK(length(fingerprint)=64),
  created_at TEXT NOT NULL,
  CHECK(balance_account<>pl_account),
  PRIMARY KEY(company_id,id),
  UNIQUE(company_id,accrual_entry_id),
  UNIQUE(company_id,command_key),
  FOREIGN KEY(company_id,balance_account) REFERENCES accounts(company_id,code),
  FOREIGN KEY(company_id,pl_account) REFERENCES accounts(company_id,code),
  FOREIGN KEY(company_id,accrual_entry_id) REFERENCES journal_entries(company_id,id)
) WITHOUT ROWID;
-- §6: one settlement at most per accrual; its journal reverses the accrual journal.
CREATE TABLE accrual_settlements (
  company_id TEXT NOT NULL, accrual_id TEXT NOT NULL,
  outcome TEXT NOT NULL CHECK(outcome IN ('reversed','voided')),
  entry_id TEXT NOT NULL,
  command_key TEXT NOT NULL CHECK(length(command_key)=64),
  fingerprint TEXT NOT NULL CHECK(length(fingerprint)=64),
  created_at TEXT NOT NULL,
  PRIMARY KEY(company_id,accrual_id),
  UNIQUE(company_id,entry_id),
  UNIQUE(company_id,command_key),
  FOREIGN KEY(company_id,accrual_id) REFERENCES accruals(company_id,id),
  FOREIGN KEY(company_id,entry_id) REFERENCES journal_entries(company_id,id)
) WITHOUT ROWID;
CREATE INDEX accruals_created ON accruals(company_id,created_at DESC,id DESC);
CREATE INDEX accruals_period_name ON accruals(company_id,period,name);
CREATE INDEX accruals_reversal_date ON accruals(company_id,reversal_date);

-- §4 (FR-132 “冲回无来源拒绝”): a settlement needs the A → entry `reverse` edge, dated as its outcome.
CREATE TRIGGER accrual_settlements_source BEFORE INSERT ON accrual_settlements BEGIN
  SELECT RAISE(ABORT,'accrual settlement without source') WHERE NOT EXISTS (
    SELECT 1 FROM accruals a
    JOIN journal_corrections c ON c.company_id=a.company_id AND c.original_id=a.accrual_entry_id
    JOIN journal_entries e ON e.company_id=c.company_id AND e.id=c.output_id
    WHERE a.company_id=NEW.company_id AND a.id=NEW.accrual_id
      AND c.output_id=NEW.entry_id AND c.operation='reverse'
      AND e.accounting_date=CASE NEW.outcome WHEN 'reversed' THEN a.reversal_date ELSE a.accrual_date END);
END;

CREATE TRIGGER accruals_no_update BEFORE UPDATE ON accruals BEGIN SELECT RAISE(ABORT,'immutable accrual'); END;
CREATE TRIGGER accruals_no_delete BEFORE DELETE ON accruals BEGIN SELECT RAISE(ABORT,'immutable accrual'); END;
CREATE TRIGGER accrual_settlements_no_update BEFORE UPDATE ON accrual_settlements BEGIN SELECT RAISE(ABORT,'immutable accrual'); END;
CREATE TRIGGER accrual_settlements_no_delete BEFORE DELETE ON accrual_settlements BEGIN SELECT RAISE(ABORT,'immutable accrual'); END;
