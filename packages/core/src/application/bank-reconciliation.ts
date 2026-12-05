// FAMA-16 (D935): the server side of FA-6 uses the browser's calculation unchanged.
export {
  BANK_RECONCILIATION_MAX_ITEMS,
  bankReconciliationInputSchema,
  bankReconciliationTables,
  calculateBankReconciliation,
  type BankReconciliationInputs,
  type BankReconciliationResult,
} from "@erp/core/contracts/bank-reconciliation";
