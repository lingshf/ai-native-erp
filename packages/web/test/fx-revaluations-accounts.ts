// FX-08c page tests: the chart of accounts the stand-in server answers with.
import type { AccountDto } from "@erp/core/contracts";

const account = (code: string, fields: Partial<AccountDto>): AccountDto => ({
  code,
  name: `Account ${code}`,
  category: "ASSET",
  reportGroup: "cash",
  normalSide: "DEBIT",
  purpose: "general",
  controlModule: null,
  contraOf: null,
  manualAllowed: true,
  active: true,
  revision: 1,
  builtin: false,
  ...fields,
});
const pnl = { reportGroup: "otherRevenue", normalSide: "CREDIT" } as const;
export const accounts = [
  account("1002", {}),
  account("1199", {}),
  account("1122", { controlModule: "AR", purpose: "control", reportGroup: "receivables" }),
  account("6061", { ...pnl, category: "REVENUE" }),
  account("6062", { ...pnl, category: "REVENUE" }),
  account("6603", { category: "EXPENSE", reportGroup: "otherExpense" }),
  account("6604", { category: "EXPENSE", reportGroup: "otherExpense" }),
];
