-- FG32-A (D1197): prepaid-expense and deferred-revenue amortization schedules, each period's
-- DEFER posting and its reversal. Every FG32-A table is created here, once.
-- Append-only; no backfill (existing companies have no schedules); no existing table changes.
-- Rollback: migrations only go forward and there is no reverse script. To roll back, restore the
-- 037 snapshot taken with `backup` before the upgrade, using the previous release's `restore`
-- (maintenance procedure in the infra README). The previous release refuses a database at 038, so
-- dropping these tables is not a rollback.
CREATE TABLE deferral_schedules (
  company_id TEXT NOT NULL, id TEXT NOT NULL CHECK(length(id)=36),
  kind TEXT NOT NULL CHECK(kind IN ('prepaid','deferred')),
  method TEXT NOT NULL CHECK(method IN ('monthly','daily')),
  name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 80 AND name=trim(name)),
  total_minor INTEGER NOT NULL CHECK(typeof(total_minor)='integer' AND total_minor BETWEEN 1 AND 9007199254740991),
  start_date TEXT NOT NULL CHECK(length(start_date)=10),
  end_date TEXT NOT NULL CHECK(length(end_date)=10),
  period_count INTEGER NOT NULL CHECK(typeof(period_count)='integer' AND period_count BETWEEN 1 AND 120),
  balance_account TEXT NOT NULL,
  pl_account TEXT NOT NULL,
  source_journal_id TEXT NOT NULL,
  command_key TEXT NOT NULL CHECK(length(command_key)=64),
  fingerprint TEXT NOT NULL CHECK(length(fingerprint)=64),
  created_at TEXT NOT NULL,
  CHECK(start_date<=end_date),
  CHECK(balance_account<>pl_account),
  PRIMARY KEY(company_id,id),
  UNIQUE(company_id,command_key),
  FOREIGN KEY(company_id,balance_account) REFERENCES accounts(company_id,code),
  FOREIGN KEY(company_id,pl_account) REFERENCES accounts(company_id,code),
  FOREIGN KEY(company_id,source_journal_id) REFERENCES journal_entries(company_id,id)
) WITHOUT ROWID;
-- §8: every period's amount, written once with its schedule and never recomputed.
CREATE TABLE deferral_schedule_lines (
  company_id TEXT NOT NULL, schedule_id TEXT NOT NULL,
  period TEXT NOT NULL CHECK(period GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]' AND substr(period,6,2) BETWEEN '01' AND '12'),
  seq INTEGER NOT NULL CHECK(typeof(seq)='integer' AND seq BETWEEN 1 AND 120),
  weight INTEGER NOT NULL CHECK(typeof(weight)='integer' AND weight>=1),
  amount_minor INTEGER NOT NULL CHECK(typeof(amount_minor)='integer' AND amount_minor BETWEEN 0 AND 9007199254740991),
  PRIMARY KEY(company_id,schedule_id,period),
  UNIQUE(company_id,schedule_id,seq),
  FOREIGN KEY(company_id,schedule_id) REFERENCES deferral_schedules(company_id,id)
) WITHOUT ROWID;
CREATE TABLE deferral_postings (
  company_id TEXT NOT NULL, schedule_id TEXT NOT NULL, period TEXT NOT NULL,
  attempt INTEGER NOT NULL CHECK(typeof(attempt)='integer' AND attempt>=1),
  entry_id TEXT NOT NULL,
  accounting_date TEXT NOT NULL CHECK(length(accounting_date)=10),
  command_key TEXT NOT NULL CHECK(length(command_key)=64),
  fingerprint TEXT NOT NULL CHECK(length(fingerprint)=64),
  created_at TEXT NOT NULL,
  CHECK(substr(accounting_date,1,7)=period),
  PRIMARY KEY(company_id,schedule_id,period,attempt),
  UNIQUE(company_id,entry_id),
  UNIQUE(company_id,command_key),
  FOREIGN KEY(company_id,schedule_id,period) REFERENCES deferral_schedule_lines(company_id,schedule_id,period),
  FOREIGN KEY(company_id,entry_id) REFERENCES journal_entries(company_id,id)
) WITHOUT ROWID;
-- §7: one reversal at most per posting, keyed by the posting it reverses.
CREATE TABLE deferral_reversals (
  company_id TEXT NOT NULL, schedule_id TEXT NOT NULL, period TEXT NOT NULL,
  attempt INTEGER NOT NULL,
  reversal_entry_id TEXT NOT NULL,
  command_key TEXT NOT NULL CHECK(length(command_key)=64),
  fingerprint TEXT NOT NULL CHECK(length(fingerprint)=64),
  created_at TEXT NOT NULL,
  PRIMARY KEY(company_id,schedule_id,period,attempt),
  UNIQUE(company_id,reversal_entry_id),
  UNIQUE(company_id,command_key),
  FOREIGN KEY(company_id,schedule_id,period,attempt) REFERENCES deferral_postings(company_id,schedule_id,period,attempt),
  FOREIGN KEY(company_id,reversal_entry_id) REFERENCES journal_entries(company_id,id)
) WITHOUT ROWID;
CREATE INDEX deferral_schedules_created ON deferral_schedules(company_id,created_at DESC,id DESC);
CREATE INDEX deferral_schedules_source ON deferral_schedules(company_id,source_journal_id,balance_account);

-- §8: a period holds at most one standing posting, and its attempts are numbered 1, 2, … with no gap.
CREATE TRIGGER deferral_postings_attempt BEFORE INSERT ON deferral_postings BEGIN
  SELECT RAISE(ABORT,'deferral posting conflict') WHERE
    EXISTS (SELECT 1 FROM deferral_postings p
            WHERE p.company_id=NEW.company_id AND p.schedule_id=NEW.schedule_id AND p.period=NEW.period
              AND NOT EXISTS (SELECT 1 FROM deferral_reversals r
                              WHERE r.company_id=p.company_id AND r.schedule_id=p.schedule_id
                                AND r.period=p.period AND r.attempt=p.attempt))
    OR NEW.attempt<>1+(SELECT count(*) FROM deferral_postings p
            WHERE p.company_id=NEW.company_id AND p.schedule_id=NEW.schedule_id AND p.period=NEW.period);
END;

CREATE TRIGGER deferral_schedules_no_update BEFORE UPDATE ON deferral_schedules BEGIN SELECT RAISE(ABORT,'immutable deferral schedule'); END;
CREATE TRIGGER deferral_schedules_no_delete BEFORE DELETE ON deferral_schedules BEGIN SELECT RAISE(ABORT,'immutable deferral schedule'); END;
CREATE TRIGGER deferral_schedule_lines_no_update BEFORE UPDATE ON deferral_schedule_lines BEGIN SELECT RAISE(ABORT,'immutable deferral schedule'); END;
CREATE TRIGGER deferral_schedule_lines_no_delete BEFORE DELETE ON deferral_schedule_lines BEGIN SELECT RAISE(ABORT,'immutable deferral schedule'); END;
CREATE TRIGGER deferral_postings_no_update BEFORE UPDATE ON deferral_postings BEGIN SELECT RAISE(ABORT,'immutable deferral schedule'); END;
CREATE TRIGGER deferral_postings_no_delete BEFORE DELETE ON deferral_postings BEGIN SELECT RAISE(ABORT,'immutable deferral schedule'); END;
CREATE TRIGGER deferral_reversals_no_update BEFORE UPDATE ON deferral_reversals BEGIN SELECT RAISE(ABORT,'immutable deferral schedule'); END;
CREATE TRIGGER deferral_reversals_no_delete BEFORE DELETE ON deferral_reversals BEGIN SELECT RAISE(ABORT,'immutable deferral schedule'); END;
