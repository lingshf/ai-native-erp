-- FX-12 (D816; fx design §12, §13.3, §13.4): U and revaluation-line storage bounded per object, so a
-- revaluation confirm dirties pages in proportion to its own rows, not to the run history.
-- fx_unrealized_entries keeps every column, row and rule but becomes the U journal clustered by
-- source: one source's rows (a run, settlement or action) are one contiguous key range. Reads by
-- cutoff use the date index. fx_unrealized_balances holds the running U sum per item, P&L account
-- and dimension key; a trigger maintains it in the inserting statement's transaction, and a sum of
-- zero keeps no row. fx_revaluation_lines loses its object-first index: the guard reads the lines
-- of the runs that can still matter (fx-revaluation.ts). No table references fx_unrealized_entries.

-- The U journal: the 026 table with a source-first primary key, columns in the same order.
CREATE TABLE fx_unrealized_entries_new (
  company_id TEXT NOT NULL, item_id TEXT NOT NULL,
  source_kind TEXT NOT NULL CHECK(source_kind IN ('revaluation','settlement','action')),
  source_id TEXT NOT NULL,
  pl_account TEXT NOT NULL, dimension_key TEXT NOT NULL,
  effective_date TEXT NOT NULL CHECK(length(effective_date)=10),
  amount_acc_minor INTEGER NOT NULL CHECK(amount_acc_minor<>0),
  PRIMARY KEY(company_id,source_kind,source_id,item_id,pl_account,dimension_key),
  FOREIGN KEY(company_id,item_id) REFERENCES open_items(company_id,item_id)
) WITHOUT ROWID;

-- Copy every row, then replace the old table (its triggers go with it).
INSERT INTO fx_unrealized_entries_new(company_id,item_id,source_kind,source_id,pl_account,
    dimension_key,effective_date,amount_acc_minor)
  SELECT company_id,item_id,source_kind,source_id,pl_account,dimension_key,effective_date,amount_acc_minor
  FROM fx_unrealized_entries;
DROP TABLE fx_unrealized_entries;
ALTER TABLE fx_unrealized_entries_new RENAME TO fx_unrealized_entries;

-- Cutoff reads: the entries dated after a cutoff, per item, covered by this index.
CREATE INDEX fx_unrealized_entries_date
  ON fx_unrealized_entries(company_id,effective_date,item_id,amount_acc_minor);

-- U per item, P&L account and dimension key: the journal's signed sum, zero sums omitted.
CREATE TABLE fx_unrealized_balances (
  company_id TEXT NOT NULL, item_id TEXT NOT NULL,
  pl_account TEXT NOT NULL, dimension_key TEXT NOT NULL,
  amount_acc_minor INTEGER NOT NULL,
  PRIMARY KEY(company_id,item_id,pl_account,dimension_key)
) WITHOUT ROWID;

-- Backfill from the journal.
INSERT INTO fx_unrealized_balances(company_id,item_id,pl_account,dimension_key,amount_acc_minor)
  SELECT company_id,item_id,pl_account,dimension_key,sum(amount_acc_minor) FROM fx_unrealized_entries
  GROUP BY company_id,item_id,pl_account,dimension_key HAVING sum(amount_acc_minor)<>0;

-- The 026 rules of the journal, unchanged.
CREATE TRIGGER fx_unrealized_entries_foreign_item BEFORE INSERT ON fx_unrealized_entries
WHEN (SELECT currency FROM open_items WHERE company_id=NEW.company_id AND item_id=NEW.item_id)
  =(SELECT currency FROM ledger_companies WHERE company_id=NEW.company_id)
BEGIN SELECT RAISE(ABORT,'unrealized fx needs a foreign item'); END;
CREATE TRIGGER fx_unrealized_entries_no_update BEFORE UPDATE ON fx_unrealized_entries BEGIN SELECT RAISE(ABORT,'immutable fx amounts'); END;
CREATE TRIGGER fx_unrealized_entries_no_delete BEFORE DELETE ON fx_unrealized_entries BEGIN SELECT RAISE(ABORT,'immutable fx amounts'); END;

-- Each journal row adds to its balance; a balance that reaches zero is removed.
CREATE TRIGGER fx_unrealized_entries_balance AFTER INSERT ON fx_unrealized_entries BEGIN
  INSERT INTO fx_unrealized_balances(company_id,item_id,pl_account,dimension_key,amount_acc_minor)
    VALUES(NEW.company_id,NEW.item_id,NEW.pl_account,NEW.dimension_key,NEW.amount_acc_minor)
    ON CONFLICT(company_id,item_id,pl_account,dimension_key)
    DO UPDATE SET amount_acc_minor=amount_acc_minor+excluded.amount_acc_minor;
  DELETE FROM fx_unrealized_balances WHERE company_id=NEW.company_id AND item_id=NEW.item_id
    AND pl_account=NEW.pl_account AND dimension_key=NEW.dimension_key AND amount_acc_minor=0;
END;

-- Revaluation lines: the guard no longer reads them by object.
DROP INDEX fx_revaluation_lines_object;
