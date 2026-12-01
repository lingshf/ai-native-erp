CREATE TABLE fx_document_amounts (
  company_id TEXT NOT NULL, document_id TEXT NOT NULL,
  rate_type TEXT NOT NULL, currency TEXT NOT NULL, valid_from TEXT NOT NULL, version INTEGER NOT NULL,
  rate_e8 INTEGER NOT NULL, factor INTEGER NOT NULL,
  net_acc_minor INTEGER NOT NULL, tax_acc_minor INTEGER NOT NULL, gross_acc_minor INTEGER NOT NULL,
  CHECK(gross_acc_minor=net_acc_minor+tax_acc_minor),
  PRIMARY KEY(company_id,document_id),
  FOREIGN KEY(company_id,document_id) REFERENCES trade_documents(company_id,document_id),
  FOREIGN KEY(company_id,rate_type,currency,valid_from,version) REFERENCES fx_rates(company_id,rate_type,currency,valid_from,version)
) WITHOUT ROWID;

CREATE TABLE fx_document_line_amounts (
  company_id TEXT NOT NULL, document_id TEXT NOT NULL, line_id TEXT NOT NULL,
  net_acc_minor INTEGER NOT NULL, deductible_tax_acc_minor INTEGER NOT NULL,
  expense_tax_acc_minor INTEGER NOT NULL, gross_acc_minor INTEGER NOT NULL,
  CHECK(gross_acc_minor=net_acc_minor+deductible_tax_acc_minor+expense_tax_acc_minor),
  PRIMARY KEY(company_id,document_id,line_id),
  FOREIGN KEY(company_id,document_id) REFERENCES fx_document_amounts(company_id,document_id),
  FOREIGN KEY(company_id,document_id,line_id) REFERENCES trade_document_lines(company_id,document_id,line_id)
) WITHOUT ROWID;

CREATE TABLE fx_item_amounts (
  company_id TEXT NOT NULL, item_id TEXT NOT NULL,
  rate_type TEXT NOT NULL, currency TEXT NOT NULL, valid_from TEXT NOT NULL, version INTEGER NOT NULL,
  rate_e8 INTEGER NOT NULL, factor INTEGER NOT NULL,
  gross_acc_minor INTEGER NOT NULL CHECK(gross_acc_minor>0), net_acc_minor INTEGER NOT NULL, tax_acc_minor INTEGER NOT NULL,
  CHECK(gross_acc_minor=net_acc_minor+tax_acc_minor),
  PRIMARY KEY(company_id,item_id),
  FOREIGN KEY(company_id,item_id) REFERENCES open_items(company_id,item_id),
  FOREIGN KEY(company_id,rate_type,currency,valid_from,version) REFERENCES fx_rates(company_id,rate_type,currency,valid_from,version)
) WITHOUT ROWID;

CREATE TABLE fx_settlement_amounts (
  company_id TEXT NOT NULL, settlement_id TEXT NOT NULL, item_id TEXT NOT NULL,
  rate_type TEXT NOT NULL, currency TEXT NOT NULL, valid_from TEXT NOT NULL, version INTEGER NOT NULL,
  rate_e8 INTEGER NOT NULL, factor INTEGER NOT NULL,
  hist_acc_minor INTEGER NOT NULL,
  unrealized_acc_minor INTEGER NOT NULL,
  paid_acc_minor INTEGER NOT NULL,
  discount_acc_minor INTEGER NOT NULL,
  realized_acc_minor INTEGER NOT NULL,
  CHECK(realized_acc_minor=paid_acc_minor-hist_acc_minor),
  PRIMARY KEY(company_id,settlement_id,item_id),
  FOREIGN KEY(company_id,settlement_id,item_id) REFERENCES settlements(company_id,settlement_id,item_id),
  FOREIGN KEY(company_id,rate_type,currency,valid_from,version) REFERENCES fx_rates(company_id,rate_type,currency,valid_from,version)
) WITHOUT ROWID;

CREATE TABLE fx_action_item_amounts (
  company_id TEXT NOT NULL, action_id TEXT NOT NULL, item_id TEXT NOT NULL,
  hist_acc_minor INTEGER NOT NULL, unrealized_acc_minor INTEGER NOT NULL, realized_acc_minor INTEGER NOT NULL,
  PRIMARY KEY(company_id,action_id,item_id),
  FOREIGN KEY(company_id,action_id,item_id) REFERENCES trade_action_items(company_id,action_id,item_id)
) WITHOUT ROWID;

CREATE TABLE fx_unrealized_entries (
  company_id TEXT NOT NULL, item_id TEXT NOT NULL,
  source_kind TEXT NOT NULL CHECK(source_kind IN ('revaluation','settlement','action')),
  source_id TEXT NOT NULL,
  pl_account TEXT NOT NULL, dimension_key TEXT NOT NULL,
  effective_date TEXT NOT NULL CHECK(length(effective_date)=10),
  amount_acc_minor INTEGER NOT NULL CHECK(amount_acc_minor<>0),
  PRIMARY KEY(company_id,item_id,source_kind,source_id,pl_account,dimension_key),
  FOREIGN KEY(company_id,item_id) REFERENCES open_items(company_id,item_id)
) WITHOUT ROWID;

CREATE TABLE journal_line_currency (
  company_id TEXT NOT NULL, entry_id TEXT NOT NULL, line_no INTEGER NOT NULL,
  account TEXT NOT NULL, currency TEXT NOT NULL,
  debit_txn_minor INTEGER NOT NULL CHECK(debit_txn_minor>=0),
  credit_txn_minor INTEGER NOT NULL CHECK(credit_txn_minor>=0),
  rate_e8 INTEGER NOT NULL, factor INTEGER NOT NULL,
  PRIMARY KEY(company_id,entry_id,line_no),
  FOREIGN KEY(company_id,entry_id,line_no) REFERENCES journal_lines(company_id,entry_id,line_no)
) WITHOUT ROWID;
CREATE INDEX journal_line_currency_account ON journal_line_currency(company_id,account,currency);

-- Consistency checks. A missing parent row passes here so that its foreign key reports it.
CREATE TRIGGER fx_document_amounts_currency BEFORE INSERT ON fx_document_amounts
WHEN NEW.currency=(SELECT currency FROM ledger_companies WHERE company_id=NEW.company_id)
  OR NEW.currency<>(SELECT currency FROM trade_documents WHERE company_id=NEW.company_id AND document_id=NEW.document_id)
BEGIN SELECT RAISE(ABORT,'fx document amounts need the foreign document currency'); END;
CREATE TRIGGER fx_document_amounts_rate BEFORE INSERT ON fx_document_amounts
WHEN EXISTS (SELECT 1 FROM fx_rates WHERE company_id=NEW.company_id AND rate_type=NEW.rate_type
  AND currency=NEW.currency AND valid_from=NEW.valid_from AND version=NEW.version
  AND (rate_e8<>NEW.rate_e8 OR factor<>NEW.factor))
BEGIN SELECT RAISE(ABORT,'fx snapshot differs from its rate'); END;

CREATE TRIGGER fx_item_amounts_currency BEFORE INSERT ON fx_item_amounts
WHEN NEW.currency=(SELECT currency FROM ledger_companies WHERE company_id=NEW.company_id)
  OR NEW.currency<>(SELECT currency FROM open_items WHERE company_id=NEW.company_id AND item_id=NEW.item_id)
BEGIN SELECT RAISE(ABORT,'fx item amounts need the foreign item currency'); END;
CREATE TRIGGER fx_item_amounts_rate BEFORE INSERT ON fx_item_amounts
WHEN EXISTS (SELECT 1 FROM fx_rates WHERE company_id=NEW.company_id AND rate_type=NEW.rate_type
  AND currency=NEW.currency AND valid_from=NEW.valid_from AND version=NEW.version
  AND (rate_e8<>NEW.rate_e8 OR factor<>NEW.factor))
BEGIN SELECT RAISE(ABORT,'fx snapshot differs from its rate'); END;

CREATE TRIGGER fx_settlement_amounts_currency BEFORE INSERT ON fx_settlement_amounts
WHEN NEW.currency<>(SELECT currency FROM open_items WHERE company_id=NEW.company_id AND item_id=NEW.item_id)
BEGIN SELECT RAISE(ABORT,'fx settlement amounts need the item currency'); END;
CREATE TRIGGER fx_settlement_amounts_rate BEFORE INSERT ON fx_settlement_amounts
WHEN EXISTS (SELECT 1 FROM fx_rates WHERE company_id=NEW.company_id AND rate_type=NEW.rate_type
  AND currency=NEW.currency AND valid_from=NEW.valid_from AND version=NEW.version
  AND (rate_e8<>NEW.rate_e8 OR factor<>NEW.factor))
BEGIN SELECT RAISE(ABORT,'fx snapshot differs from its rate'); END;

CREATE TRIGGER fx_unrealized_entries_foreign_item BEFORE INSERT ON fx_unrealized_entries
WHEN (SELECT currency FROM open_items WHERE company_id=NEW.company_id AND item_id=NEW.item_id)
  =(SELECT currency FROM ledger_companies WHERE company_id=NEW.company_id)
BEGIN SELECT RAISE(ABORT,'unrealized fx needs a foreign item'); END;

CREATE TRIGGER journal_line_currency_line BEFORE INSERT ON journal_line_currency
WHEN NEW.currency=(SELECT currency FROM ledger_companies WHERE company_id=NEW.company_id)
  OR NEW.account<>(SELECT account_code FROM journal_lines
    WHERE company_id=NEW.company_id AND entry_id=NEW.entry_id AND line_no=NEW.line_no)
BEGIN SELECT RAISE(ABORT,'journal line currency needs a foreign currency and the line account'); END;

CREATE TRIGGER fx_document_amounts_no_update BEFORE UPDATE ON fx_document_amounts BEGIN SELECT RAISE(ABORT,'immutable fx amounts'); END;
CREATE TRIGGER fx_document_amounts_no_delete BEFORE DELETE ON fx_document_amounts BEGIN SELECT RAISE(ABORT,'immutable fx amounts'); END;
CREATE TRIGGER fx_document_line_amounts_no_update BEFORE UPDATE ON fx_document_line_amounts BEGIN SELECT RAISE(ABORT,'immutable fx amounts'); END;
CREATE TRIGGER fx_document_line_amounts_no_delete BEFORE DELETE ON fx_document_line_amounts BEGIN SELECT RAISE(ABORT,'immutable fx amounts'); END;
CREATE TRIGGER fx_item_amounts_no_update BEFORE UPDATE ON fx_item_amounts BEGIN SELECT RAISE(ABORT,'immutable fx amounts'); END;
CREATE TRIGGER fx_item_amounts_no_delete BEFORE DELETE ON fx_item_amounts BEGIN SELECT RAISE(ABORT,'immutable fx amounts'); END;
CREATE TRIGGER fx_settlement_amounts_no_update BEFORE UPDATE ON fx_settlement_amounts BEGIN SELECT RAISE(ABORT,'immutable fx amounts'); END;
CREATE TRIGGER fx_settlement_amounts_no_delete BEFORE DELETE ON fx_settlement_amounts BEGIN SELECT RAISE(ABORT,'immutable fx amounts'); END;
CREATE TRIGGER fx_action_item_amounts_no_update BEFORE UPDATE ON fx_action_item_amounts BEGIN SELECT RAISE(ABORT,'immutable fx amounts'); END;
CREATE TRIGGER fx_action_item_amounts_no_delete BEFORE DELETE ON fx_action_item_amounts BEGIN SELECT RAISE(ABORT,'immutable fx amounts'); END;
CREATE TRIGGER fx_unrealized_entries_no_update BEFORE UPDATE ON fx_unrealized_entries BEGIN SELECT RAISE(ABORT,'immutable fx amounts'); END;
CREATE TRIGGER fx_unrealized_entries_no_delete BEFORE DELETE ON fx_unrealized_entries BEGIN SELECT RAISE(ABORT,'immutable fx amounts'); END;
CREATE TRIGGER journal_line_currency_no_update BEFORE UPDATE ON journal_line_currency BEGIN SELECT RAISE(ABORT,'immutable fx amounts'); END;
CREATE TRIGGER journal_line_currency_no_delete BEFORE DELETE ON journal_line_currency BEGIN SELECT RAISE(ABORT,'immutable fx amounts'); END;
