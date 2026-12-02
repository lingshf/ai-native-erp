import { useQuery } from "@tanstack/react-query";
import type { AccountDto } from "@erp/core/contracts/master-data";
import type { FxRevaluationText } from "../ui/fx-revaluation-labels.ts";
import { Field } from "../fx/fx-parts.tsx";
import { fetchAccounts, keys } from "./revaluation-api.ts";

// FX-08c: account choice in the pattern of the trade master `AccountPicker`
// (trade-master/account-picker.tsx): every account read once, offered only where it fits.
const ordinary = (account: AccountDto) =>
  account.active && account.contraOf === null && account.purpose === "general";
export const fits = {
  /** §6.5: an ordinary profit-and-loss account. */
  profitAndLoss: (account: AccountDto) =>
    ordinary(account) && (account.category === "REVENUE" || account.category === "EXPENSE"),
  /** A cash or bank account: an ordinary asset outside any subledger. */
  cash: (account: AccountDto) =>
    ordinary(account) && account.category === "ASSET" && account.controlModule === null,
};

/** The company's accounts; nested under the accounts page key so its saves refresh this too. */
export const useAccounts = (company: string) =>
  useQuery({
    queryKey: keys.accounts(company),
    queryFn: ({ signal }) => fetchAccounts(company, signal),
  });

/** One account field; a value outside the offered list (a saved one) stays selectable. */
export function AccountSelect({
  t,
  id,
  label,
  value,
  error,
  options,
  disabled,
  onChange,
}: {
  t: FxRevaluationText;
  id: string;
  label: string;
  value: string;
  error: string | null;
  options: readonly AccountDto[];
  disabled: boolean;
  onChange: (code: string) => void;
}) {
  const kept = value && !options.some((account) => account.code === value);
  return (
    <Field id={id} label={label} error={error}>
      {(aria) => (
        <select
          {...aria}
          required
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="">{t("fx.chooseAccount")}</option>
          {kept && <option value={value}>{value}</option>}
          {options.map((account) => (
            <option key={account.code} value={account.code}>
              {account.code} · {account.name}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}
