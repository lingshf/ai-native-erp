import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import type { BankAccount } from "@erp/core/contracts/bank-statement";
import { bankKeys, fetchAccounts, issueOfError, postAccount, refusalOf } from "./bank-api.ts";
import type { BankText } from "./bank-labels.ts";
import { LoadFailed, Refusals } from "./bank-shared.tsx";

type Props = { company: string; t: BankText };
type Chooser = Props & { selected: string; onSelect: (bankAccount: string) => void };

/** §2: a cash ledger account and a name; a refusal says why, a failure offers [Retry]. */
function RegisterForm({ company, t, onSelect }: Omit<Chooser, "selected">) {
  const client = useQueryClient();
  const [accountCode, setAccountCode] = useState("");
  const [name, setName] = useState("");
  const register = useMutation({
    mutationFn: () => postAccount(company, accountCode.trim(), name.trim()),
    onSuccess: (account) => {
      void client.invalidateQueries({ queryKey: bankKeys.accounts(company) });
      onSelect(account.id);
    },
  });
  const issue = issueOfError(register.error);
  return (
    <form
      className="bank-register"
      aria-labelledby="bank-register"
      onSubmit={(event) => {
        event.preventDefault();
        register.mutate();
      }}
    >
      <h2 id="bank-register">{t("bankStatement.register")}</h2>
      <p id="bank-register-hint">{t("bankStatement.registerHint")}</p>
      <div className="ui-field">
        <label htmlFor="bank-accountCode">{t("bankStatement.accountCode")}</label>
        <input
          id="bank-accountCode"
          required
          maxLength={40}
          aria-describedby="bank-register-hint"
          value={accountCode}
          onChange={(event) => setAccountCode(event.target.value)}
        />
      </div>
      <div className="ui-field">
        <label htmlFor="bank-accountName">{t("bankStatement.accountName")}</label>
        <input
          id="bank-accountName"
          required
          maxLength={80}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </div>
      {issue && <Refusals refusals={[refusalOf(issue)]} t={t} />}
      {register.isError && !issue && <LoadFailed t={t} retry={() => register.mutate()} />}
      <div className="ui-form-actions">
        <button type="submit" className="btn btn-primary" disabled={register.isPending}>
          {t("bankStatement.registerSubmit")}
        </button>
      </div>
    </form>
  );
}

function AccountSelect({
  accounts,
  selected,
  t,
  onSelect,
}: Omit<Chooser, "company"> & { accounts: readonly BankAccount[] }) {
  return (
    <div className="ui-field">
      <label htmlFor="bank-account">{t("bankStatement.account")}</label>
      <select id="bank-account" value={selected} onChange={(event) => onSelect(event.target.value)}>
        <option value="">{t("bankStatement.chooseAccount")}</option>
        {accounts.map((account) => (
          <option key={account.id} value={account.id}>
            {t("bankStatement.accountOption", account)}
          </option>
        ))}
      </select>
    </div>
  );
}

/**
 * §11 entry: the registered accounts to choose from; a single account is chosen for the user,
 * and the register form shows while no registered account is chosen.
 */
export function AccountPanel({ company, selected, t, onSelect }: Chooser) {
  const accounts = useQuery({
    queryKey: bankKeys.accounts(company),
    queryFn: ({ signal }) => fetchAccounts(company, signal),
  });
  const items = accounts.data?.items ?? [];
  const only = items.length === 1 ? items[0]?.id : undefined;
  // Once per visit, so choosing "Choose an account" afterwards keeps the register form open.
  const offered = useRef(false);
  useEffect(() => {
    if (!only || offered.current) return;
    offered.current = true;
    if (!selected) onSelect(only);
  }, [only, selected, onSelect]);
  if (accounts.isPending) return <p role="status">{t("master.loading")}</p>;
  if (accounts.isError) return <LoadFailed t={t} retry={() => void accounts.refetch()} />;
  const chosen = items.some((account) => account.id === selected);
  return (
    <>
      {items.length > 0 ? (
        <AccountSelect
          accounts={items}
          selected={chosen ? selected : ""}
          t={t}
          onSelect={onSelect}
        />
      ) : (
        <p>{t("bankStatement.noAccounts")}</p>
      )}
      {!chosen && <RegisterForm company={company} t={t} onSelect={onSelect} />}
    </>
  );
}
