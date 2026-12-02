import type { FormEvent } from "react";
import type { AccountDto } from "@erp/core/contracts/master-data";
import type { VarianceAccountsDto } from "@erp/core/contracts/variance";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Role, VarianceIssues } from "./variance-issues.ts";
import type { VarianceText } from "./variance-labels.ts";

export const roles = [
  "productionCost",
  "materials",
  "wages",
  "materialsPrice",
  "materialsQuantity",
  "labourRate",
  "labourEfficiency",
] as const satisfies readonly Role[];
export type ChosenAccounts = Partial<VarianceAccountsDto>;

const complete = (chosen: ChosenAccounts): chosen is VarianceAccountsDto =>
  roles.every((role) => !!chosen[role]);

/**
 * FAMA-07 (D863): the seven accounts of the entry and "Fill into journal (not saved)". A journal
 * preview issue on a line shows next to that line's select; any other issue above the selects.
 */
export function VarianceAccountsCard({
  accounts,
  failed,
  chosen,
  choose,
  fill,
  pending,
  issues,
  t,
}: {
  accounts: readonly AccountDto[];
  failed: boolean;
  chosen: ChosenAccounts;
  choose: (chosen: ChosenAccounts) => void;
  fill: (accounts: VarianceAccountsDto) => void;
  pending: boolean;
  issues: VarianceIssues | null;
  t: VarianceText;
}) {
  function submit(event: FormEvent) {
    event.preventDefault();
    if (complete(chosen)) fill(chosen);
  }
  return (
    <form
      className="card variance-accounts"
      aria-labelledby="variance-accounts-title"
      onSubmit={submit}
    >
      <h3 id="variance-accounts-title">{t("variance.accounts")}</h3>
      <p className="variance-hint">{t("variance.accountsHint")}</p>
      {failed && (
        <MessageBar tone="danger" role="alert">
          {t("variance.accountsFailed")}
        </MessageBar>
      )}
      {issues && issues.top.length > 0 && (
        <MessageBar tone="danger" role="alert">
          {t("variance.notPosted")} {issues.top.join(" ")}
        </MessageBar>
      )}
      <fieldset className="ui-form-grid" disabled={pending}>
        {roles.map((role) => {
          const issue = issues?.roles[role];
          return (
            <div className="ui-field" key={role}>
              <label htmlFor={`variance-account-${role}`}>{t(`variance.${role}`)}</label>
              <select
                id={`variance-account-${role}`}
                required
                value={chosen[role] ?? ""}
                aria-invalid={issue ? true : undefined}
                aria-describedby={issue ? `variance-account-${role}-issue` : undefined}
                onChange={(event) => choose({ ...chosen, [role]: event.target.value })}
              >
                <option value="">{t("variance.choose")}</option>
                {accounts.map((account) => (
                  <option key={account.code} value={account.code}>
                    {account.code} · {account.name}
                  </option>
                ))}
              </select>
              {issue && (
                <span className="variance-issue" id={`variance-account-${role}-issue`} role="alert">
                  {issue}
                </span>
              )}
            </div>
          );
        })}
      </fieldset>
      <div className="ui-form-actions">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? t("variance.filling") : t("variance.fill")}
        </button>
      </div>
    </form>
  );
}
