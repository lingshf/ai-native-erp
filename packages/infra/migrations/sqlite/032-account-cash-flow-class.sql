-- FAMA-04 (D843, D854; design/tasks/FAMA-teaching-scenarios.md §FAMA-04). An optional cash flow
-- class override per account; NULL means the class follows report_group. Cash accounts are the cash
-- itself and never carry an override. Every existing account keeps NULL, so reports are unchanged.
ALTER TABLE accounts ADD COLUMN cash_flow_class TEXT
  CHECK(cash_flow_class IS NULL OR (cash_flow_class IN ('operating','investing','financing') AND report_group<>'cash'));
