CREATE INDEX journal_entries_tax_date ON journal_entries(company_id,tax_date);

CREATE TABLE tax_settlement_settings (
  company_id TEXT NOT NULL REFERENCES ledger_companies(company_id),
  revision INTEGER NOT NULL CHECK(typeof(revision)='integer' AND revision>=1),
  boundary_sequence INTEGER NOT NULL CHECK(typeof(boundary_sequence)='integer' AND boundary_sequence>=0),
  settlement_account TEXT NOT NULL,
  payment_account TEXT NOT NULL,
  recorded_at TEXT NOT NULL,
  PRIMARY KEY(company_id,revision),
  FOREIGN KEY(company_id,settlement_account) REFERENCES accounts(company_id,code),
  FOREIGN KEY(company_id,payment_account) REFERENCES accounts(company_id,code)
);
CREATE TABLE tax_position_events (
  company_id TEXT NOT NULL REFERENCES ledger_companies(company_id),
  sequence INTEGER NOT NULL CHECK(typeof(sequence)='integer' AND sequence>=1),
  event_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('statement','payment','cancel')),
  cancels TEXT,
  tax_period TEXT CHECK(tax_period IS NULL OR (length(tax_period)=7 AND tax_period GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]')),
  accounting_date TEXT NOT NULL CHECK(length(accounting_date)=10),
  amount_minor INTEGER NOT NULL CHECK(typeof(amount_minor)='integer'),
  settlement_account TEXT NOT NULL,
  journal_id TEXT,
  settings_revision INTEGER NOT NULL,
  recorded_at TEXT NOT NULL,
  PRIMARY KEY(company_id,sequence),
  UNIQUE(company_id,event_id),
  UNIQUE(company_id,cancels),
  FOREIGN KEY(company_id,cancels) REFERENCES tax_position_events(company_id,event_id),
  FOREIGN KEY(company_id,journal_id) REFERENCES journal_entries(company_id,id),
  FOREIGN KEY(company_id,settings_revision) REFERENCES tax_settlement_settings(company_id,revision),
  CHECK((kind='statement')=(tax_period IS NOT NULL)),
  CHECK((kind='cancel')=(cancels IS NOT NULL)),
  CHECK(kind!='payment' OR (amount_minor>0 AND journal_id IS NOT NULL)),
  CHECK(journal_id IS NOT NULL OR amount_minor=0)
);
CREATE TABLE tax_statement_lines (
  company_id TEXT NOT NULL,
  event_id TEXT NOT NULL,
  group_no INTEGER NOT NULL CHECK(typeof(group_no)='integer' AND group_no>=1),
  account TEXT NOT NULL,
  dimensions TEXT NOT NULL CHECK(json_valid(dimensions) AND json_type(dimensions)='object'),
  net_minor INTEGER NOT NULL CHECK(typeof(net_minor)='integer'),
  journal_line_no INTEGER CHECK(journal_line_no IS NULL OR journal_line_no BETWEEN 1 AND 500),
  detail_count INTEGER NOT NULL CHECK(detail_count>=1),
  CHECK((net_minor=0)=(journal_line_no IS NULL)),
  PRIMARY KEY(company_id,event_id,group_no),
  FOREIGN KEY(company_id,event_id) REFERENCES tax_position_events(company_id,event_id)
);
CREATE TABLE tax_statement_details (
  company_id TEXT NOT NULL,
  event_id TEXT NOT NULL,
  entry_id TEXT NOT NULL,
  line_no INTEGER NOT NULL,
  group_no INTEGER NOT NULL,
  net_minor INTEGER NOT NULL,
  PRIMARY KEY(company_id,event_id,entry_id,line_no),
  FOREIGN KEY(company_id,entry_id,line_no) REFERENCES journal_lines(company_id,entry_id,line_no),
  FOREIGN KEY(company_id,event_id,group_no) REFERENCES tax_statement_lines(company_id,event_id,group_no)
);
CREATE TABLE tax_detail_claims (
  company_id TEXT NOT NULL,
  entry_id TEXT NOT NULL,
  line_no INTEGER NOT NULL,
  event_id TEXT NOT NULL,
  PRIMARY KEY(company_id,entry_id,line_no),
  FOREIGN KEY(company_id,event_id,entry_id,line_no)
    REFERENCES tax_statement_details(company_id,event_id,entry_id,line_no)
);

CREATE TRIGGER tax_settlement_settings_no_update BEFORE UPDATE ON tax_settlement_settings BEGIN SELECT RAISE(ABORT,'immutable tax evidence'); END;
CREATE TRIGGER tax_settlement_settings_no_delete BEFORE DELETE ON tax_settlement_settings BEGIN SELECT RAISE(ABORT,'immutable tax evidence'); END;
CREATE TRIGGER tax_position_events_no_update BEFORE UPDATE ON tax_position_events BEGIN SELECT RAISE(ABORT,'immutable tax evidence'); END;
CREATE TRIGGER tax_position_events_no_delete BEFORE DELETE ON tax_position_events BEGIN SELECT RAISE(ABORT,'immutable tax evidence'); END;
CREATE TRIGGER tax_statement_lines_no_update BEFORE UPDATE ON tax_statement_lines BEGIN SELECT RAISE(ABORT,'immutable tax evidence'); END;
CREATE TRIGGER tax_statement_lines_no_delete BEFORE DELETE ON tax_statement_lines BEGIN SELECT RAISE(ABORT,'immutable tax evidence'); END;
CREATE TRIGGER tax_statement_details_no_update BEFORE UPDATE ON tax_statement_details BEGIN SELECT RAISE(ABORT,'immutable tax evidence'); END;
CREATE TRIGGER tax_statement_details_no_delete BEFORE DELETE ON tax_statement_details BEGIN SELECT RAISE(ABORT,'immutable tax evidence'); END;
CREATE TRIGGER tax_detail_claims_no_update BEFORE UPDATE ON tax_detail_claims BEGIN SELECT RAISE(ABORT,'immutable tax claim'); END;
CREATE TRIGGER tax_detail_claims_release BEFORE DELETE ON tax_detail_claims
WHEN NOT EXISTS (
  SELECT 1 FROM tax_position_events WHERE company_id=OLD.company_id AND cancels=OLD.event_id
)
BEGIN SELECT RAISE(ABORT,'tax claim released only by a cancel event'); END;
CREATE TRIGGER tax_position_events_cancel BEFORE INSERT ON tax_position_events
WHEN NEW.kind='cancel' AND NOT EXISTS (
  SELECT 1 FROM tax_position_events WHERE company_id=NEW.company_id AND event_id=NEW.cancels
    AND kind<>'cancel' AND (journal_id IS NULL)=(NEW.journal_id IS NULL)
)
BEGIN SELECT RAISE(ABORT,'tax cancel must reverse a statement or payment like for like'); END;
