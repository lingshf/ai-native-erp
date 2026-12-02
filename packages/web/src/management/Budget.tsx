import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useCompanyPages } from "../companies/sandbox-banner.tsx";
import { activeCompany, missingCompany } from "../companies/company-switcher.tsx";
import { CompanySelector } from "../ledger-reports/company-selector.tsx";
import { ledgerT } from "../ledger-reports/types.ts";
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { BudgetEditor } from "./budget-editor.tsx";
import { budgetText, type BudgetText } from "./budget-labels.ts";
import { type BudgetGroup, budgetGroups } from "./budget-model.ts";
import { useBudgetActual, useBudgetSave, useBudgetView } from "./use-budget.ts";
import "./budget.css";

const thisMonth = () => new Date().toISOString().slice(0, 7);
const validMonth = (value: string | null) => (value && /^\d{4}-\d\d$/u.test(value) ? value : null);

/**
 * FAMA-08 (D846, D861): budget vs actual for one company and month. The month is in the address
 * (`?company=…&month=…`); switching company or month with unsaved budget cells asks first.
 */
export function Budget({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = budgetText(language);
  const [params, setParams] = useSearchParams();
  const [dirty, setDirty] = useState(false);
  const companies = useCompanyPages();
  const items = companies.data?.pages.flatMap((page) => page.items) ?? [];
  const asked = params.get("company");
  const company = activeCompany(items, asked);
  const month = validMonth(params.get("month")) ?? thisMonth();
  if (companies.isPending) return <p role="status">{t("master.loading")}</p>;
  if (companies.isSuccess && !company && asked !== null)
    return (
      <MessageBar tone="danger" role="alert">
        {missingCompany(language, asked)}
      </MessageBar>
    );
  if (companies.isError || !company)
    return (
      <MessageBar tone="danger" role="alert">
        {t("master.error")}{" "}
        <button type="button" className="btn btn-secondary" onClick={() => companies.refetch()}>
          {t("master.retry")}
        </button>
      </MessageBar>
    );
  const go = (next: { company: string; month: string }) => {
    if (dirty && !window.confirm(t("budget.leave"))) return;
    setDirty(false);
    setParams(next);
  };
  const selector = (
    <CompanySelector
      items={items}
      company={company}
      locked={false}
      hasNextPage={companies.hasNextPage}
      onSelect={(code) => go({ company: code, month })}
      onLoadMore={() => void companies.fetchNextPage()}
      t={ledgerT(language)}
      language={language}
    />
  );
  return (
    <section className="page budget">
      <PageHeader
        title={t("budget.title")}
        description={t("budget.description")}
        context={selector}
      />
      <TeachingTip teaching={teaching} title={t("budget.teachingTitle")}>
        {t("budget.teaching")}
      </TeachingTip>
      <label className="budget-field">
        {t("budget.month")}
        <input
          type="month"
          value={month}
          required
          onChange={(event) => {
            const next = validMonth(event.target.value);
            if (next) go({ company: company.code, month: next });
          }}
        />
      </label>
      <BudgetMonth
        key={`${company.code} ${month}`}
        company={company.code}
        month={month}
        setDirty={setDirty}
        preferences={preferences}
        t={t}
      />
    </section>
  );
}

type MonthProps = {
  company: string;
  month: string;
  setDirty: (dirty: boolean) => void;
  preferences: Preferences;
  t: BudgetText;
};

function BudgetMonth({ company, month, setDirty, preferences, t }: MonthProps) {
  const view = useBudgetView(company, month);
  const actual = useBudgetActual(company, month);
  const save = useBudgetSave();
  const [group, setGroup] = useState<BudgetGroup | "">("");
  if (view.isPending || actual.isPending) return <p role="status">{t("master.loading")}</p>;
  if (view.isError || actual.isError)
    return (
      <MessageBar tone="danger" role="alert">
        {t("master.error")}{" "}
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => void Promise.all([view.refetch(), actual.refetch()])}
        >
          {t("master.retry")}
        </button>
      </MessageBar>
    );
  return (
    <>
      <label className="budget-field">
        {t("budget.group")}
        <select value={group} onChange={(event) => setGroup(event.target.value as BudgetGroup)}>
          <option value="">{t("budget.allGroups")}</option>
          {budgetGroups.map((name) => (
            <option key={name} value={name}>
              {t(`budget.group.${name}`)}
            </option>
          ))}
        </select>
      </label>
      <BudgetEditor
        key={view.data.revision}
        view={view.data}
        actual={actual.data}
        group={group || undefined}
        save={save}
        setDirty={setDirty}
        preferences={preferences}
        t={t}
      />
    </>
  );
}
