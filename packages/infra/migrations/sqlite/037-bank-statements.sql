-- FG26 (D1177, D1178): bank accounts, imported bank statements, their matches to the ledger,
-- bank-initiated adjustments and statement events. Every FG26 table is created here, once.
-- Append-only; no backfill (existing companies have no bank statements); no existing table changes.
-- Rollback: migrations only go forward and there is no reverse script. To roll back, restore the
-- 036 snapshot taken with `backup` before the upgrade, using the previous release's `restore`
-- (maintenance procedure in the infra README). The previous release refuses a database at 037, so
-- dropping these tables is not a rollback.
CREATE TABLE bank_accounts (
  company_id TEXT NOT NULL, id TEXT NOT NULL CHECK(length(id)=36),
  account_code TEXT NOT NULL,
  name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 80),
  command_key TEXT NOT NULL CHECK(length(command_key)=36),
  created_at TEXT NOT NULL,
  PRIMARY KEY(company_id,id),
  UNIQUE(company_id,account_code),
  FOREIGN KEY(company_id,account_code) REFERENCES accounts(company_id,code)
) WITHOUT ROWID;
CREATE TABLE bank_statements (
  company_id TEXT NOT NULL, id TEXT NOT NULL CHECK(length(id)=36),
  bank_account_id TEXT NOT NULL,
  number TEXT NOT NULL CHECK(length(number) BETWEEN 1 AND 40 AND number NOT GLOB '*[^ -~]*'),
  start_date TEXT NOT NULL CHECK(length(start_date)=10),
  end_date TEXT NOT NULL CHECK(length(end_date)=10),
  opening_minor INTEGER NOT NULL CHECK(typeof(opening_minor)='integer' AND abs(opening_minor)<=9007199254740991),
  closing_minor INTEGER NOT NULL CHECK(typeof(closing_minor)='integer' AND abs(closing_minor)<=9007199254740991),
  file_sha256 TEXT NOT NULL CHECK(length(file_sha256)=64),
  command_key TEXT NOT NULL CHECK(length(command_key)=36),
  line_count INTEGER NOT NULL CHECK(typeof(line_count)='integer' AND line_count BETWEEN 1 AND 2000),
  replaces_number TEXT CHECK(replaces_number IS NULL OR (length(replaces_number) BETWEEN 1 AND 40 AND replaces_number NOT GLOB '*[^ -~]*')),
  created_at TEXT NOT NULL,
  CHECK(start_date<=end_date),
  PRIMARY KEY(company_id,id),
  UNIQUE(company_id,bank_account_id,number),
  FOREIGN KEY(company_id,bank_account_id) REFERENCES bank_accounts(company_id,id)
) WITHOUT ROWID;
CREATE TABLE bank_statement_lines (
  company_id TEXT NOT NULL, statement_id TEXT NOT NULL,
  line_no INTEGER NOT NULL CHECK(typeof(line_no)='integer' AND line_no BETWEEN 1 AND 2000),
  date TEXT NOT NULL CHECK(length(date)=10),
  amount_minor INTEGER NOT NULL CHECK(typeof(amount_minor)='integer' AND amount_minor<>0 AND abs(amount_minor)<=9007199254740991),
  reference TEXT NOT NULL CHECK(length(reference)<=100),
  description TEXT NOT NULL CHECK(length(description)<=200),
  bank_ref TEXT NOT NULL CHECK(length(bank_ref) BETWEEN 1 AND 60 AND bank_ref NOT GLOB '*[^ -~]*' AND substr(bank_ref,1,1)<>' '),
  PRIMARY KEY(company_id,statement_id,line_no),
  FOREIGN KEY(company_id,statement_id) REFERENCES bank_statements(company_id,id)
) WITHOUT ROWID;
CREATE TABLE bank_adjustments (
  company_id TEXT NOT NULL, id TEXT NOT NULL CHECK(length(id)=36),
  statement_id TEXT NOT NULL, line_no INTEGER NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('fee','interest','other','correction')),
  counter_account TEXT NOT NULL,
  entry_id TEXT NOT NULL,
  fingerprint TEXT NOT NULL CHECK(length(fingerprint)=64),
  PRIMARY KEY(company_id,id),
  UNIQUE(company_id,entry_id),
  FOREIGN KEY(company_id,statement_id,line_no) REFERENCES bank_statement_lines(company_id,statement_id,line_no),
  FOREIGN KEY(company_id,counter_account) REFERENCES accounts(company_id,code),
  FOREIGN KEY(company_id,entry_id) REFERENCES journal_entries(company_id,id)
) WITHOUT ROWID;
CREATE TABLE bank_adjustment_reversals (
  company_id TEXT NOT NULL, adjustment_id TEXT NOT NULL,
  reversal_entry_id TEXT NOT NULL,
  fingerprint TEXT NOT NULL CHECK(length(fingerprint)=64),
  PRIMARY KEY(company_id,adjustment_id),
  UNIQUE(company_id,reversal_entry_id),
  FOREIGN KEY(company_id,adjustment_id) REFERENCES bank_adjustments(company_id,id),
  FOREIGN KEY(company_id,reversal_entry_id) REFERENCES journal_entries(company_id,id)
) WITHOUT ROWID;
CREATE TABLE bank_matches (
  company_id TEXT NOT NULL, id TEXT NOT NULL CHECK(length(id)=36),
  statement_id TEXT NOT NULL, line_no INTEGER NOT NULL,
  journal_entry_id TEXT,
  journal_line_no INTEGER,
  rule TEXT NOT NULL CHECK(rule IN ('reference','amountDate','manual','adjustment','correction')),
  adjustment_entry_id TEXT,
  day_gap INTEGER NOT NULL CHECK(typeof(day_gap)='integer' AND day_gap>=0),
  cross_period_confirmed INTEGER NOT NULL CHECK(cross_period_confirmed IN (0,1)),
  actor TEXT NOT NULL CHECK(actor='LOCAL'),
  created_at TEXT NOT NULL,
  CHECK(day_gap<=3 OR cross_period_confirmed=1),
  CHECK((journal_entry_id IS NULL) = (journal_line_no IS NULL)),
  CHECK((rule IN ('adjustment','correction')) = (adjustment_entry_id IS NOT NULL)),
  PRIMARY KEY(company_id,id),
  FOREIGN KEY(company_id,statement_id,line_no) REFERENCES bank_statement_lines(company_id,statement_id,line_no),
  FOREIGN KEY(company_id,journal_entry_id,journal_line_no) REFERENCES journal_lines(company_id,entry_id,line_no),
  FOREIGN KEY(company_id,adjustment_entry_id) REFERENCES bank_adjustments(company_id,entry_id)
) WITHOUT ROWID;
CREATE TABLE bank_match_events (
  company_id TEXT NOT NULL, match_id TEXT NOT NULL,
  seq INTEGER NOT NULL CHECK(typeof(seq)='integer' AND seq>=1),
  kind TEXT NOT NULL CHECK(kind='unmatched'),
  recorded_at TEXT NOT NULL,
  PRIMARY KEY(company_id,match_id,seq),
  FOREIGN KEY(company_id,match_id) REFERENCES bank_matches(company_id,id)
) WITHOUT ROWID;
CREATE TABLE bank_statement_events (
  company_id TEXT NOT NULL, statement_id TEXT NOT NULL,
  seq INTEGER NOT NULL CHECK(typeof(seq)='integer' AND seq>=1),
  kind TEXT NOT NULL CHECK(kind IN ('voided','completed','reopened')),
  b_end_minor INTEGER CHECK(b_end_minor IS NULL OR (typeof(b_end_minor)='integer' AND abs(b_end_minor)<=9007199254740991)),
  t_out_minor INTEGER CHECK(t_out_minor IS NULL OR (typeof(t_out_minor)='integer' AND abs(t_out_minor)<=9007199254740991)),
  t_ahead_minor INTEGER CHECK(t_ahead_minor IS NULL OR (typeof(t_ahead_minor)='integer' AND abs(t_ahead_minor)<=9007199254740991)),
  reason TEXT CHECK(reason IS NULL OR length(trim(reason)) BETWEEN 1 AND 200),
  recorded_at TEXT NOT NULL,
  CHECK((kind='completed') = (b_end_minor IS NOT NULL AND t_out_minor IS NOT NULL AND t_ahead_minor IS NOT NULL)),
  CHECK((kind='reopened') = (reason IS NOT NULL)),
  PRIMARY KEY(company_id,statement_id,seq),
  FOREIGN KEY(company_id,statement_id) REFERENCES bank_statements(company_id,id)
) WITHOUT ROWID;
CREATE INDEX bank_statements_account_start ON bank_statements(company_id,bank_account_id,start_date);
CREATE INDEX bank_matches_journal_line ON bank_matches(company_id,journal_entry_id,journal_line_no);
CREATE INDEX bank_matches_statement_line ON bank_matches(company_id,statement_id,line_no);

-- §5: the one definition of a valid match, shared by the trigger below and the read model. A match
-- stops being valid when it is unmatched, or when its voucher or its BANK entry is corrected.
CREATE VIEW bank_valid_matches AS
SELECT m.* FROM bank_matches m
WHERE NOT EXISTS (SELECT 1 FROM bank_match_events e
                  WHERE e.company_id=m.company_id AND e.match_id=m.id AND e.kind='unmatched')
  AND NOT EXISTS (SELECT 1 FROM journal_corrections c
                  WHERE c.company_id=m.company_id
                    AND (c.original_id=m.journal_entry_id OR c.original_id=m.adjustment_entry_id));
-- One valid match per statement line and per journal line; no match to a corrected voucher; and
-- no new match while the line still carries an unreversed BANK entry of another match (§6).
CREATE TRIGGER bank_matches_one_valid BEFORE INSERT ON bank_matches BEGIN
  SELECT RAISE(ABORT,'bank match conflict') WHERE
    EXISTS (SELECT 1 FROM bank_valid_matches v WHERE v.company_id=NEW.company_id
            AND v.statement_id=NEW.statement_id AND v.line_no=NEW.line_no)
    OR (NEW.journal_entry_id IS NOT NULL AND EXISTS (SELECT 1 FROM bank_valid_matches v
            WHERE v.company_id=NEW.company_id AND v.journal_entry_id=NEW.journal_entry_id
              AND v.journal_line_no=NEW.journal_line_no))
    OR EXISTS (SELECT 1 FROM journal_corrections c WHERE c.company_id=NEW.company_id
            AND (c.original_id=NEW.journal_entry_id OR c.original_id=NEW.adjustment_entry_id));
  SELECT RAISE(ABORT,'reverse_required') WHERE EXISTS (SELECT 1 FROM bank_adjustments a
            WHERE a.company_id=NEW.company_id AND a.statement_id=NEW.statement_id AND a.line_no=NEW.line_no
              AND a.entry_id IS NOT NEW.adjustment_entry_id
              AND NOT EXISTS (SELECT 1 FROM journal_corrections c
                              WHERE c.company_id=a.company_id AND c.original_id=a.entry_id));
END;
-- An adjustment or correction match is undone only by reversing its BANK entry (§5).
CREATE TRIGGER bank_match_events_no_bank_entry BEFORE INSERT ON bank_match_events BEGIN
  SELECT RAISE(ABORT,'reverse_required') WHERE EXISTS (SELECT 1 FROM bank_matches m
            WHERE m.company_id=NEW.company_id AND m.id=NEW.match_id AND m.rule IN ('adjustment','correction'));
END;

CREATE TRIGGER bank_accounts_no_update BEFORE UPDATE ON bank_accounts BEGIN SELECT RAISE(ABORT,'immutable bank statement'); END;
CREATE TRIGGER bank_accounts_no_delete BEFORE DELETE ON bank_accounts BEGIN SELECT RAISE(ABORT,'immutable bank statement'); END;
CREATE TRIGGER bank_statements_no_update BEFORE UPDATE ON bank_statements BEGIN SELECT RAISE(ABORT,'immutable bank statement'); END;
CREATE TRIGGER bank_statements_no_delete BEFORE DELETE ON bank_statements BEGIN SELECT RAISE(ABORT,'immutable bank statement'); END;
CREATE TRIGGER bank_statement_lines_no_update BEFORE UPDATE ON bank_statement_lines BEGIN SELECT RAISE(ABORT,'immutable bank statement'); END;
CREATE TRIGGER bank_statement_lines_no_delete BEFORE DELETE ON bank_statement_lines BEGIN SELECT RAISE(ABORT,'immutable bank statement'); END;
CREATE TRIGGER bank_adjustments_no_update BEFORE UPDATE ON bank_adjustments BEGIN SELECT RAISE(ABORT,'immutable bank statement'); END;
CREATE TRIGGER bank_adjustments_no_delete BEFORE DELETE ON bank_adjustments BEGIN SELECT RAISE(ABORT,'immutable bank statement'); END;
CREATE TRIGGER bank_adjustment_reversals_no_update BEFORE UPDATE ON bank_adjustment_reversals BEGIN SELECT RAISE(ABORT,'immutable bank statement'); END;
CREATE TRIGGER bank_adjustment_reversals_no_delete BEFORE DELETE ON bank_adjustment_reversals BEGIN SELECT RAISE(ABORT,'immutable bank statement'); END;
CREATE TRIGGER bank_matches_no_update BEFORE UPDATE ON bank_matches BEGIN SELECT RAISE(ABORT,'immutable bank statement'); END;
CREATE TRIGGER bank_matches_no_delete BEFORE DELETE ON bank_matches BEGIN SELECT RAISE(ABORT,'immutable bank statement'); END;
CREATE TRIGGER bank_match_events_no_update BEFORE UPDATE ON bank_match_events BEGIN SELECT RAISE(ABORT,'immutable bank statement'); END;
CREATE TRIGGER bank_match_events_no_delete BEFORE DELETE ON bank_match_events BEGIN SELECT RAISE(ABORT,'immutable bank statement'); END;
CREATE TRIGGER bank_statement_events_no_update BEFORE UPDATE ON bank_statement_events BEGIN SELECT RAISE(ABORT,'immutable bank statement'); END;
CREATE TRIGGER bank_statement_events_no_delete BEFORE DELETE ON bank_statement_events BEGIN SELECT RAISE(ABORT,'immutable bank statement'); END;
