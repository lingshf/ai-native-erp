-- FAMA-02a (D842; design/tasks/FAMA-teaching-scenarios.md §3). A sandbox company holds demo or
-- practice data. Every existing company is a real one (0). The flag is set once on insert and can
-- never change in either direction; the trigger is the storage-level guarantee behind the API.
ALTER TABLE ledger_companies ADD COLUMN sandbox INTEGER NOT NULL DEFAULT 0
  CHECK(typeof(sandbox)='integer' AND sandbox IN (0,1));

CREATE TRIGGER ledger_companies_sandbox_fixed BEFORE UPDATE OF sandbox ON ledger_companies
WHEN NEW.sandbox IS NOT OLD.sandbox
BEGIN
  SELECT RAISE(ABORT, 'ledger_companies.sandbox is immutable');
END;
