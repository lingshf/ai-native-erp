import { useState } from "react";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { useAccountWindow } from "./accounts/account-window.ts";
import {
  accountsPageSchema,
  companiesPageSchema,
  type AccountCommand,
  type AccountDto,
  type CompanyDto,
} from "@erp/core/contracts/master-data";
import type { Language, Preferences } from "./ui/index.ts";
import { masterRequest } from "./master-data-client.ts";
import { PageHeader, TeachingTip } from "./ui/components/index.tsx";
import "./pages/accounts.css";
import { AccountEditor } from "./accounts/account-editor.tsx";
import { AccountRows } from "./accounts/account-rows.tsx";
import { useRowPanel } from "./accounts/account-interpret.tsx";
import { accountT, failure, type T } from "./accounts/account-messages.ts";
import { CompanySwitcher, activeCompany } from "./companies/company-switcher.tsx";

const fresh = (company: string): AccountCommand => ({
  company,
  code: "",
  name: "",
  category: "ASSET",
  reportGroup: "cash",
  normalSide: "DEBIT",
  purpose: "general",
  controlModule: null,
  contraOf: null,
  manualAllowed: true,
  active: true,
  revision: 0,
});
export function Accounts({ preferences }: { preferences: Preferences }) {
  const t = accountT(preferences.language);
  // FAMA-02c (D842): the company lives in the address, so the app bar and links follow it.
  const [params, setParams] = useSearchParams();
  const setSelected = (code: string) => setParams({ company: code });
  const companies = useInfiniteQuery({
    queryKey: ["companies"],
    initialPageParam: "",
    queryFn: ({ pageParam, signal }) =>
      masterRequest(
        `/api/v1/companies?limit=100${pageParam ? `&cursor=${encodeURIComponent(pageParam)}` : ""}`,
        companiesPageSchema,
        { signal },
      ),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
  const items = companies.data?.pages.flatMap((page) => page.items) ?? [];
  const company = activeCompany(items, params.get("company"));
  if (companies.isPending) return <p role="status">{t("master.loading")}</p>;
  if (companies.isError)
    return (
      <section role="alert" className="message-bar danger">
        <p className="text">{t(failure(companies.error))}</p>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => void companies.refetch()}
        >
          {t("master.retry")}
        </button>
      </section>
    );
  return (
    <section className="page accounts">
      <PageHeader
        title={t("master.title")}
        description={t("master.description")}
        context={
          <>
            <CompanySwitcher
              id="master-company"
              label={t("master.company")}
              language={preferences.language}
              companies={items}
              value={company?.code ?? ""}
              onChange={(code) => setSelected(code)}
            />
            {companies.hasNextPage && (
              <button
                type="button"
                className="btn btn-secondary"
                disabled={companies.isFetchingNextPage}
                onClick={() => void companies.fetchNextPage()}
              >
                {t("master.loadMore")}
              </button>
            )}
          </>
        }
      />
      <TeachingTip teaching={preferences.teaching} title={t("master.teachingTitle")}>
        {t("master.teaching")}
      </TeachingTip>
      {company && (
        <CompanyAccounts
          key={company.code}
          company={company}
          teaching={preferences.teaching}
          language={preferences.language}
        />
      )}
    </section>
  );
}
// TLIST-03: "Refresh list" only re-reads the list, so it stays enabled while the editor is open.
function AccountActions({
  editing,
  onNew,
  onRefresh,
  t,
}: {
  editing: boolean;
  onNew: () => void;
  onRefresh: () => void;
  t: T;
}) {
  return (
    <div className="acct-actions">
      <button
        type="button"
        className={`btn ${editing ? "btn-secondary" : "btn-primary"}`}
        onClick={onNew}
      >
        {t("master.new")}
      </button>
      <button type="button" className="btn btn-secondary" onClick={onRefresh}>
        {t("master.listRefresh")}
      </button>
    </div>
  );
}
/** The editor's command for an existing account: its fields and revision, no list-only flags. */
const editCommand = (company: string, account: AccountDto): AccountCommand => ({
  company,
  code: account.code,
  name: account.name,
  category: account.category,
  reportGroup: account.reportGroup,
  normalSide: account.normalSide,
  purpose: account.purpose,
  controlModule: account.controlModule,
  contraOf: account.contraOf,
  manualAllowed: account.manualAllowed,
  active: account.active,
  revision: account.revision,
  ...(account.cashFlowClass ? { cashFlowClass: account.cashFlowClass } : {}),
});

/** The company's chart, 100 accounts a page; `rows` is every loaded page in order. */
function useAccountPages(company: string) {
  const queryKey = ["accounts", company];
  const accounts = useInfiniteQuery({
    queryKey,
    refetchOnMount: true,
    initialPageParam: "",
    queryFn: ({ pageParam, signal }) =>
      masterRequest(
        `/api/v1/accounts?company=${encodeURIComponent(company)}&limit=100${pageParam ? `&cursor=${encodeURIComponent(pageParam)}` : ""}`,
        accountsPageSchema,
        { signal },
      ),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
  const rows = accounts.data?.pages.flatMap((page) => page.items) ?? [];
  return { queryKey, accounts, rows };
}

function CompanyAccounts({
  company,
  teaching,
  language,
}: {
  company: CompanyDto;
  teaching: boolean;
  language: Language;
}) {
  const t = accountT(language);
  const client = useQueryClient();
  const [editing, setEditing] = useState<AccountCommand | null>(null);
  const { queryKey, accounts, rows } = useAccountPages(company.code);
  const slot = useRowPanel(company.code, rows);
  const view = useAccountWindow(rows, slot.panel?.code);
  const refresh = () => void client.resetQueries({ queryKey, exact: true });
  return (
    <>
      <AccountActions
        editing={editing !== null}
        onNew={() => setEditing(fresh(company.code))}
        onRefresh={refresh}
        t={t}
      />
      {accounts.isPending && <p role="status">{t("master.loading")}</p>}
      {accounts.isError && (
        <p role="alert" className="message-bar danger">
          <span className="text">{t(failure(accounts.error))}</span>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => void accounts.refetch()}
          >
            {t("master.retry")}
          </button>
        </p>
      )}
      {accounts.data && (
        <AccountRows
          rows={rows}
          company={company}
          teaching={teaching}
          language={language}
          t={t}
          edit={(account) => setEditing(editCommand(company.code, account))}
          slot={slot}
          view={view}
        />
      )}
      {accounts.hasNextPage && (
        <button
          type="button"
          className="btn btn-secondary acct-more"
          disabled={accounts.isFetchingNextPage}
          onClick={() => void accounts.fetchNextPage()}
        >
          {t("master.loadMore")}
        </button>
      )}
      {editing && (
        <AccountEditor
          key={`${editing.code}:${editing.revision}`}
          initial={editing}
          t={t}
          cancel={() => setEditing(null)}
          saved={() => {
            setEditing(null);
            void client.invalidateQueries({ queryKey });
          }}
        />
      )}
    </>
  );
}
