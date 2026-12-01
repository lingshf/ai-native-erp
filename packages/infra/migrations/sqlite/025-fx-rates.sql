CREATE TABLE currencies (
  company_id TEXT NOT NULL REFERENCES ledger_companies(company_id),
  code TEXT NOT NULL CHECK(length(code)=3 AND code GLOB '[A-Z][A-Z][A-Z]'),
  scale INTEGER NOT NULL CHECK(typeof(scale)='integer' AND scale BETWEEN 0 AND 4),
  active INTEGER NOT NULL CHECK(active IN (0,1)),
  recorded_at TEXT NOT NULL,
  PRIMARY KEY(company_id,code)
) WITHOUT ROWID;
INSERT INTO currencies SELECT company_id,currency,scale,1,'1970-01-01T00:00:00.000Z' FROM ledger_companies;

CREATE TABLE fx_rates (
  company_id TEXT NOT NULL,
  rate_type TEXT NOT NULL CHECK(rate_type IN ('spot','closing')),
  currency TEXT NOT NULL,
  valid_from TEXT NOT NULL CHECK(length(valid_from)=10),
  version INTEGER NOT NULL CHECK(typeof(version)='integer' AND version>=1),
  rate_e8 INTEGER NOT NULL CHECK(typeof(rate_e8)='integer' AND rate_e8>0),
  factor INTEGER NOT NULL CHECK(factor IN (1,10,100,1000,10000)),
  note TEXT NOT NULL CHECK(length(note)<=200),
  recorded_at TEXT NOT NULL,
  PRIMARY KEY(company_id,rate_type,currency,valid_from,version),
  FOREIGN KEY(company_id,currency) REFERENCES currencies(company_id,code)
) WITHOUT ROWID;

CREATE TABLE account_currencies (
  company_id TEXT NOT NULL,
  account TEXT NOT NULL,
  currency TEXT NOT NULL,
  recorded_at TEXT NOT NULL,
  PRIMARY KEY(company_id,account),
  FOREIGN KEY(company_id,account) REFERENCES accounts(company_id,code),
  FOREIGN KEY(company_id,currency) REFERENCES currencies(company_id,code)
) WITHOUT ROWID;

CREATE TABLE fx_settings (
  company_id TEXT NOT NULL REFERENCES ledger_companies(company_id),
  revision INTEGER NOT NULL CHECK(typeof(revision)='integer' AND revision>=1),
  realized_gain TEXT NOT NULL,
  realized_loss TEXT NOT NULL,
  unrealized_gain TEXT NOT NULL,
  unrealized_loss TEXT NOT NULL,
  effective_from TEXT NOT NULL CHECK(length(effective_from)=10),
  recorded_at TEXT NOT NULL,
  PRIMARY KEY(company_id,revision),
  FOREIGN KEY(company_id,realized_gain) REFERENCES accounts(company_id,code),
  FOREIGN KEY(company_id,realized_loss) REFERENCES accounts(company_id,code),
  FOREIGN KEY(company_id,unrealized_gain) REFERENCES accounts(company_id,code),
  FOREIGN KEY(company_id,unrealized_loss) REFERENCES accounts(company_id,code)
);

CREATE TRIGGER currencies_deactivate_only BEFORE UPDATE ON currencies
WHEN NOT (OLD.active=1 AND NEW.active=0 AND NEW.company_id=OLD.company_id AND NEW.code=OLD.code
  AND NEW.scale=OLD.scale AND NEW.recorded_at=OLD.recorded_at)
  OR OLD.code=(SELECT currency FROM ledger_companies WHERE company_id=OLD.company_id)
BEGIN SELECT RAISE(ABORT,'currency may only be deactivated, never the accounting currency'); END;
CREATE TRIGGER currencies_no_delete BEFORE DELETE ON currencies BEGIN SELECT RAISE(ABORT,'immutable currency register'); END;

CREATE TRIGGER fx_rates_foreign_only BEFORE INSERT ON fx_rates
WHEN NEW.currency=(SELECT currency FROM ledger_companies WHERE company_id=NEW.company_id)
BEGIN SELECT RAISE(ABORT,'fx rate needs a foreign currency'); END;
CREATE TRIGGER fx_rates_no_update BEFORE UPDATE ON fx_rates BEGIN SELECT RAISE(ABORT,'immutable fx rates'); END;
CREATE TRIGGER fx_rates_no_delete BEFORE DELETE ON fx_rates BEGIN SELECT RAISE(ABORT,'immutable fx rates'); END;

CREATE TRIGGER account_currencies_foreign_only BEFORE INSERT ON account_currencies
WHEN NEW.currency=(SELECT currency FROM ledger_companies WHERE company_id=NEW.company_id)
BEGIN SELECT RAISE(ABORT,'account currency must be foreign'); END;
CREATE TRIGGER account_currencies_unused BEFORE INSERT ON account_currencies
WHEN EXISTS (SELECT 1 FROM journal_lines WHERE company_id=NEW.company_id AND account_code=NEW.account)
  OR EXISTS (SELECT 1 FROM accounts WHERE company_id=NEW.company_id AND code=NEW.account AND purpose='control')
BEGIN SELECT RAISE(ABORT,'account currency needs an unused non-control account'); END;
CREATE TRIGGER account_currencies_no_update BEFORE UPDATE ON account_currencies BEGIN SELECT RAISE(ABORT,'immutable account currency'); END;
CREATE TRIGGER account_currencies_no_delete BEFORE DELETE ON account_currencies BEGIN SELECT RAISE(ABORT,'immutable account currency'); END;

CREATE TRIGGER fx_settings_no_update BEFORE UPDATE ON fx_settings BEGIN SELECT RAISE(ABORT,'immutable fx settings'); END;
CREATE TRIGGER fx_settings_no_delete BEFORE DELETE ON fx_settings BEGIN SELECT RAISE(ABORT,'immutable fx settings'); END;
