-- QUO-01: sales quotes (receivables only). Quotes never post; a quote converts to exactly one order.
CREATE TABLE trade_quotes (
  company_id TEXT NOT NULL REFERENCES ledger_companies(company_id),
  quote_id TEXT NOT NULL CHECK(length(quote_id) BETWEEN 1 AND 60),
  party_id TEXT NOT NULL,
  currency TEXT NOT NULL CHECK(length(currency)=3 AND currency GLOB '[A-Z][A-Z][A-Z]'),
  quote_date TEXT NOT NULL CHECK(length(quote_date)=10),
  valid_until TEXT NOT NULL CHECK(length(valid_until)=10 AND valid_until>=quote_date),
  price_includes_tax INTEGER NOT NULL CHECK(price_includes_tax IN (0,1)),
  rounding_mode TEXT NOT NULL CHECK(rounding_mode IN ('line','document')),
  command_hash TEXT NOT NULL CHECK(length(command_hash)=64 AND command_hash NOT GLOB '*[^0-9a-f]*'),
  recorded_at TEXT NOT NULL CHECK(length(recorded_at)=24 AND recorded_at GLOB '????-??-??T??:??:??.???Z'),
  PRIMARY KEY(company_id,quote_id),
  FOREIGN KEY(company_id,party_id) REFERENCES trade_parties(company_id,code)
) WITHOUT ROWID;
CREATE TABLE trade_quote_lines (
  company_id TEXT NOT NULL,
  quote_id TEXT NOT NULL,
  line_id TEXT NOT NULL CHECK(length(line_id) BETWEEN 1 AND 60),
  line_no INTEGER NOT NULL CHECK(typeof(line_no)='integer' AND line_no BETWEEN 1 AND 100),
  product_id TEXT NOT NULL,
  tax_code TEXT NOT NULL,
  quantity TEXT NOT NULL,
  unit_price TEXT NOT NULL,
  discount_percent TEXT NOT NULL,
  taxable_charge TEXT NOT NULL,
  net_minor INTEGER NOT NULL CHECK(typeof(net_minor)='integer' AND net_minor>=0),
  tax_minor INTEGER NOT NULL CHECK(typeof(tax_minor)='integer' AND tax_minor>=0),
  gross_minor INTEGER NOT NULL CHECK(typeof(gross_minor)='integer' AND gross_minor=net_minor+tax_minor),
  PRIMARY KEY(company_id,quote_id,line_id),
  UNIQUE(company_id,quote_id,line_no),
  FOREIGN KEY(company_id,quote_id) REFERENCES trade_quotes(company_id,quote_id),
  FOREIGN KEY(company_id,product_id) REFERENCES trade_products(company_id,code),
  FOREIGN KEY(company_id,tax_code) REFERENCES trade_tax_codes(company_id,code)
) WITHOUT ROWID;
CREATE TABLE trade_quote_conversions (
  company_id TEXT NOT NULL,
  quote_id TEXT NOT NULL,
  order_id TEXT NOT NULL,
  command_hash TEXT NOT NULL CHECK(length(command_hash)=64 AND command_hash NOT GLOB '*[^0-9a-f]*'),
  recorded_at TEXT NOT NULL CHECK(length(recorded_at)=24 AND recorded_at GLOB '????-??-??T??:??:??.???Z'),
  PRIMARY KEY(company_id,quote_id),
  UNIQUE(company_id,order_id),
  FOREIGN KEY(company_id,quote_id) REFERENCES trade_quotes(company_id,quote_id),
  FOREIGN KEY(company_id,order_id) REFERENCES trade_orders(company_id,order_id)
) WITHOUT ROWID;
CREATE TRIGGER trade_quotes_no_update BEFORE UPDATE ON trade_quotes BEGIN SELECT RAISE(ABORT,'immutable trade evidence'); END;
CREATE TRIGGER trade_quotes_no_delete BEFORE DELETE ON trade_quotes BEGIN SELECT RAISE(ABORT,'immutable trade evidence'); END;
CREATE TRIGGER trade_quote_lines_no_update BEFORE UPDATE ON trade_quote_lines BEGIN SELECT RAISE(ABORT,'immutable trade evidence'); END;
CREATE TRIGGER trade_quote_lines_no_delete BEFORE DELETE ON trade_quote_lines BEGIN SELECT RAISE(ABORT,'immutable trade evidence'); END;
CREATE TRIGGER trade_quote_conversions_no_update BEFORE UPDATE ON trade_quote_conversions BEGIN SELECT RAISE(ABORT,'immutable trade evidence'); END;
CREATE TRIGGER trade_quote_conversions_no_delete BEFORE DELETE ON trade_quote_conversions BEGIN SELECT RAISE(ABORT,'immutable trade evidence'); END;
