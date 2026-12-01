import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { type AccountDto, accountsPageSchema } from "@erp/core/contracts/master-data";
import { masterRequest } from "../master-data-client.ts";
import { useAction } from "./tax-actions.ts";
import { Field, Problem, type TaxPage } from "./tax-parts.tsx";
import { saveSettings } from "./tax-writes.ts";

type Role = "settlementAccount" | "paymentAccount";
/** The accounts each role offers; the server still judges the choice (TAX_SETTLEMENT_ACCOUNT_INVALID). */
const fits: Record<Role, (account: AccountDto) => boolean> = {
  settlementAccount: (account) =>
    account.controlModule === "TAX" && account.category === "LIABILITY",
  paymentAccount: (account) => account.reportGroup === "cash" && account.purpose === "general",
};

function AccountSelect({
  page,
  role,
  accounts,
  value,
  disabled,
  onChange,
}: {
  page: TaxPage;
  role: Role;
  accounts: readonly AccountDto[];
  value: string;
  disabled: boolean;
  onChange: (code: string) => void;
}) {
  const id = `tax-${role}`;
  const options = accounts.filter((account) => account.active && fits[role](account));
  return (
    <Field id={id} label={page.t(`tax.settings.${role}`)}>
      <select
        id={id}
        value={value}
        disabled={disabled}
        aria-describedby={disabled ? "tax-settings-locked" : undefined}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">{page.t("tax.choose")}</option>
        {value && !options.some((account) => account.code === value) && (
          <option value={value}>{value}</option>
        )}
        {options.map((account) => (
          <option key={account.code} value={account.code}>
            {account.code} · {account.name}
          </option>
        ))}
      </select>
    </Field>
  );
}

type Saved = { settlementAccount: string; paymentAccount: string } | null;

/** Settlement and payment account; locked while anything is payable or carried forward. */
export function SettingsSection({
  page,
  saved,
  locked,
}: {
  page: TaxPage;
  saved: Saved;
  locked: boolean;
}) {
  const { company, t } = page;
  const accounts = useQuery({
    queryKey: ["accounts", company.code, "tax-picker"],
    queryFn: ({ signal }) =>
      masterRequest(
        `/api/v1/accounts?company=${encodeURIComponent(company.code)}&limit=500`,
        accountsPageSchema,
        { signal },
      ),
  });
  const [draft, setDraft] = useState({
    settlementAccount: saved?.settlementAccount ?? "",
    paymentAccount: saved?.paymentAccount ?? "",
  });
  const [done, setDone] = useState(false);
  const save = useAction(
    () => saveSettings({ company: company.code, ...draft }),
    () => setDone(true),
    company.code,
  );
  const select = (role: Role) => (
    <AccountSelect
      page={page}
      role={role}
      accounts={accounts.data?.items ?? []}
      value={draft[role]}
      disabled={locked}
      onChange={(code) => {
        setDone(false);
        setDraft({ ...draft, [role]: code });
      }}
    />
  );
  return (
    <section aria-labelledby="tax-settings-title" className="ui-form">
      <h3 id="tax-settings-title">{t("tax.settings")}</h3>
      {select("settlementAccount")}
      {select("paymentAccount")}
      {locked && <p id="tax-settings-locked">{t("tax.settings.locked")}</p>}
      {accounts.isError && <Problem page={page} error={null} onRetry={() => accounts.refetch()} />}
      {save.error !== null && <Problem page={page} error={save.error} onRetry={save.run} />}
      {done && <p role="status">{t("tax.settings.saved")}</p>}
      <button
        type="button"
        className="btn btn-primary"
        disabled={locked || save.pending || !draft.settlementAccount || !draft.paymentAccount}
        onClick={save.run}
      >
        {t("tax.settings.save")}
      </button>
    </section>
  );
}
