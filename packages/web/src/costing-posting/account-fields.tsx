import { useEffect } from "react";
import type { CostingLineRole } from "@erp/core/contracts/costing-posting";
import { type AccountDto, accountsPageSchema } from "@erp/core/contracts/master-data";
import { pageItems, usePages } from "../management/use-pages.ts";
import type { Refusal } from "./costing-api.ts";
import type { CostingText } from "./costing-labels.ts";

/** Every account of the company, all pages read; the service, not the list, decides what fits (§3). */
export function useCompanyAccounts(company: string): readonly AccountDto[] {
  const pages = usePages("/api/v1/accounts", company, accountsPageSchema);
  const { hasNextPage, isFetching, isError, fetchNextPage } = pages;
  useEffect(() => {
    if (hasNextPage && !isFetching && !isError) void fetchNextPage();
  }, [hasNextPage, isFetching, isError, fetchNextPage]);
  return pageItems(pages);
}

/**
 * One role's account; its refusal (§3) sits beside it. GL-COST-03: a cost pool, one per activity,
 * passes its own id and label, kept for screen readers only inside its activity's table row.
 */
export function AccountField({
  role,
  id = `costing-account-${role}`,
  label,
  hideLabel = false,
  value,
  options,
  refusal,
  t,
  onChange,
}: {
  role: CostingLineRole;
  id?: string;
  label?: string;
  hideLabel?: boolean;
  value: string;
  options: readonly AccountDto[];
  refusal: Refusal | undefined;
  t: CostingText;
  onChange: (code: string) => void;
}) {
  const errorId = `${id}-error`;
  return (
    <div className="ui-field">
      <label htmlFor={id} className={hideLabel ? "visually-hidden" : undefined}>
        {label ?? t(`costing.role.${role}`)}
      </label>
      <select
        id={id}
        required
        value={value}
        aria-invalid={refusal !== undefined}
        aria-describedby={refusal ? errorId : undefined}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">{t("costing.chooseAccount")}</option>
        {options.map((account) => (
          <option key={account.code} value={account.code}>
            {account.code} · {account.name}
          </option>
        ))}
      </select>
      {refusal && (
        <p id={errorId} className="ui-error-text">
          {t(refusal.key)}
        </p>
      )}
    </div>
  );
}

/** §1 block 3: the source type's role accounts (six or four), active accounts offered in code order. */
export function AccountFields<Role extends CostingLineRole>({
  roles,
  accounts,
  options,
  refusals,
  t,
  onChange,
}: {
  roles: readonly Role[];
  accounts: Readonly<Partial<Record<Role, string>>>;
  options: readonly AccountDto[];
  refusals: readonly Refusal[];
  t: CostingText;
  onChange: (role: Role, code: string) => void;
}) {
  const active = options.filter((account) => account.active);
  return (
    <fieldset className="costing-accounts">
      <legend>{t("costing.block.accounts")}</legend>
      {roles.map((role) => (
        <AccountField
          key={role}
          role={role}
          value={accounts[role] ?? ""}
          options={active}
          refusal={refusals.find((refusal) => refusal.path === `accounts.${role}`)}
          t={t}
          onChange={(code) => onChange(role, code)}
        />
      ))}
    </fieldset>
  );
}
