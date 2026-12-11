import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  type CashBudgetFieldCode,
  type CashBudgetInput,
  type CashBudgetQuarterlyField,
  type CashBudgetScalarField,
  calculateCashBudget,
  cashBudgetBasis,
} from "@erp/core/contracts/cash-budget";

/** Teaching sample MA-19 (FAMA-47), the same numbers as `@erp/core/textbook` `ma19Inputs`. */
const ma19Form: CashBudgetInput = {
  sales: ["400000.00", "600000.00", "500000.00", "700000.00"],
  collectRate: "60",
  openingReceivables: "120000.00",
  purchaseRate: "50",
  payRate: "50",
  openingPayables: "90000.00",
  otherExpenses: ["150000.00", "150000.00", "150000.00", "150000.00"],
  capitalSpending: ["0.00", "300000.00", "0.00", "0.00"],
  dividends: ["0.00", "0.00", "0.00", "60000.00"],
  openingCash: "50000.00",
  minimumCash: "40000.00",
  borrowUnit: "10000.00",
  interestRate: "1",
};

const blankQuarters = ["", "", "", ""] as const;
const blankForm: CashBudgetInput = {
  sales: blankQuarters,
  collectRate: "",
  openingReceivables: "",
  purchaseRate: "",
  payRate: "",
  openingPayables: "",
  otherExpenses: blankQuarters,
  capitalSpending: blankQuarters,
  dividends: blankQuarters,
  openingCash: "",
  minimumCash: "",
  borrowUnit: "",
  interestRate: "",
};

const bigintAsText = (_key: string, value: unknown) =>
  typeof value === "bigint" ? `${value}` : value;

/**
 * The business key (D1136 ⑤): the company and the input as cents and rates in ten-thousandths,
 * quarter by quarter, so "40000" and "40000.00" are one key. Input with field issues keys as typed.
 */
export function businessKey(company: string, input: CashBudgetInput): string {
  const valid = calculateCashBudget(input).status !== "fieldIssues";
  return `${company} ${JSON.stringify(valid ? cashBudgetBasis(input) : input, bigintAsText)}`;
}

/** Each filled field's problem by its key: `minimumCash`, or `sales.0` for quarter 1's sales. */
function issuesByKey(input: CashBudgetInput) {
  const calculated = calculateCashBudget(input);
  const issues = new Map<string, CashBudgetFieldCode>();
  if (calculated.status !== "fieldIssues") return { calculated, issues };
  for (const { path, code } of calculated.issues)
    if (code !== "required") issues.set(path.join("."), code);
  return { calculated, issues };
}

/**
 * FAMA-47 (D1136): MA-19's form, calculated in the browser as it is typed with the same core
 * function the `cashBudget` scope runs on the server. The form is the core input itself: four
 * fixed quarters and no names. `result` is undefined while a field is empty or wrong; `issues`
 * names only the filled fields that are wrong.
 */
export function useCashBudget() {
  const [params, setParams] = useSearchParams();
  // FAMA-09 (D880), FLAKE-15 (D951): the deep link `?sample=MA-19` is the first state.
  const [input, setInput] = useState<CashBudgetInput>(() =>
    params.get("sample") === "MA-19" ? ma19Form : blankForm,
  );
  useEffect(() => {
    if (params.get("sample") !== "MA-19") return;
    params.delete("sample");
    setParams(params, { replace: true });
  }, [params, setParams]);
  const { calculated, issues } = issuesByKey(input);
  return {
    input,
    issues,
    result: calculated.status === "fieldIssues" ? undefined : calculated,
    setField: (field: CashBudgetScalarField, value: string) =>
      setInput((current) => ({ ...current, [field]: value.trim() })),
    setQuarter: (field: CashBudgetQuarterlyField, quarter: number, value: string) =>
      setInput((current) => {
        const values = [...current[field]] as [string, string, string, string];
        values[quarter] = value.trim();
        return { ...current, [field]: values };
      }),
    loadSample: () => setInput(ma19Form),
  };
}

export type CashBudgetState = ReturnType<typeof useCashBudget>;
