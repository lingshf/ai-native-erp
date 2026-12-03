import type { FormEvent } from "react";
import type { VarianceAccountsDto } from "@erp/core/contracts/variance";
import { MessageBar } from "../ui/components/message-bar.tsx";
import { type AccountOptions, AccountField } from "./variance-account-field.tsx";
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
 * preview issue on a line shows at that line's account; any other issue above the fields.
 */
export function VarianceAccountsCard({
  options,
  failed,
  chosen,
  choose,
  fill,
  pending,
  issues,
  t,
}: {
  options: AccountOptions;
  /** Retries the account page that failed. */
  failed: (() => void) | undefined;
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
          {t("variance.accountsFailed")}{" "}
          <button type="button" className="btn btn-secondary btn-sm" onClick={failed}>
            {t("master.retry")}
          </button>
        </MessageBar>
      )}
      {issues && issues.top.length > 0 && (
        <MessageBar tone="danger" role="alert">
          {t("variance.notPosted")} {issues.top.join(" ")}
        </MessageBar>
      )}
      <fieldset className="ui-form-grid" disabled={pending}>
        {roles.map((role) => (
          <AccountField
            key={role}
            id={`variance-account-${role}`}
            label={t(`variance.${role}`)}
            value={chosen[role] ?? ""}
            choose={(code) => choose({ ...chosen, [role]: code })}
            options={options}
            issue={issues?.roles[role]}
            t={t}
          />
        ))}
      </fieldset>
      <div className="ui-form-actions">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? t("variance.filling") : t("variance.fill")}
        </button>
      </div>
    </form>
  );
}
