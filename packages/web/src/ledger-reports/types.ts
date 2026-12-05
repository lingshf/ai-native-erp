import { label, type LabelKey, type Preferences } from "../ui/index.ts";
import { cashFlowLabel, isCashFlowKey, type CashFlowKey } from "../ui/cash-flow-labels.ts";

export type T = (key: Exclude<LabelKey, "shell.httpError"> | CashFlowKey) => string;
/** The ledger reports' labels; FAMA-04 cash flow wording stays in this route (first screen ±0). */
export const ledgerT =
  (language: Preferences["language"]): T =>
  (key) =>
    isCashFlowKey(key) ? cashFlowLabel(language, key) : label(language, key);
/** FAMA-14 (D922): `ratios` reads the balance sheet response; its wording stays in its own file. */
export const views = [
  "trial",
  "income",
  "balance-sheet",
  "cash-flow",
  "reconciliation",
  "ratios",
] as const;
export type View = (typeof views)[number];
export type Format = (n: number) => string;
