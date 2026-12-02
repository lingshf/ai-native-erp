-- FAMA-08 (D846, D847, D861; design/tasks/FAMA-teaching-scenarios.md §FAMA-08). A budget per company ×
-- month × revenue or expense account. The month row carries the revision that guards a save; a
-- save replaces the month's lines. Amounts are minor units (>= 0) on the account's normal side.
CREATE TABLE ma_budget_months (
  company_id TEXT NOT NULL REFERENCES ledger_companies(company_id),
  month TEXT NOT NULL CHECK(length(month)=7 AND month GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]'),
  revision INTEGER NOT NULL CHECK(typeof(revision)='integer' AND revision>=1),
  recorded_at TEXT NOT NULL,
  PRIMARY KEY(company_id,month)
);
CREATE TABLE ma_budget_lines (
  company_id TEXT NOT NULL,
  month TEXT NOT NULL,
  account_code TEXT NOT NULL,
  amount_minor INTEGER NOT NULL CHECK(typeof(amount_minor)='integer' AND amount_minor>=0),
  PRIMARY KEY(company_id,month,account_code),
  FOREIGN KEY(company_id,month) REFERENCES ma_budget_months(company_id,month),
  FOREIGN KEY(company_id,account_code) REFERENCES accounts(company_id,code)
);
