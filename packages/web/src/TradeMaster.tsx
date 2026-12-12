import { useLayoutEffect, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { companiesPageSchema, type CompanyDto } from "@erp/core/contracts/master-data";
import { tradeKindSchema, type TradeDto } from "@erp/core/contracts/trade-master";
import { label, type Preferences } from "./ui/index.ts";
import { masterTeaching } from "./ui/trade-master-teaching.ts";
import { masterRequest } from "./master-data-client.ts";
import { guardHistory } from "./leave-guard-history.ts";
import { MessageBar, PageHeader, TeachingTip } from "./ui/components/index.tsx";
import { TradeEditor } from "./trade-master/trade-editor.tsx";
import { failure } from "./trade-master/trade-failure.ts";
import { TradeTable } from "./trade-master/trade-table.tsx";
import { useTradePage } from "./trade-master/use-trade-page.ts";
import { usePinnedRowPanel } from "./ai-interpret/use-row-panel.ts";
import {
  idleGuard,
  type EditorGuard,
  type T,
  type TradeKind,
} from "./trade-master/trade-master-types.ts";
import "./pages/master.css";
import { CompanySwitcher, activeCompany } from "./companies/company-switcher.tsx";

const tradeKinds = tradeKindSchema.options;
function useTradeLeaveGuard(guard: EditorGuard, discard: string) {
  // Layout effect: armed in the commit that made the editor dirty (see trade-invoices/use-invoice-leave-guard.ts).
  useLayoutEffect(() => {
    if (!guard.dirty && !guard.pending) return;
    const mayLeave = () => !guard.pending && window.confirm(discard);
    // Back/Forward: a cancel keeps the address and the draft (leave-guard-history.ts).
    const guarded = guardHistory(mayLeave);
    const click = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (
        !(link instanceof HTMLAnchorElement) ||
        link.href === guarded.here() ||
        link.target === "_blank" ||
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      if (!mayLeave()) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    const unload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    document.addEventListener("click", click, true);
    window.addEventListener("beforeunload", unload);
    return () => {
      guarded.dispose();
      document.removeEventListener("click", click, true);
      window.removeEventListener("beforeunload", unload);
    };
  }, [guard.dirty, guard.pending, discard]);
}
function Notice({ error, retry, t }: { error: unknown; retry: () => void; t: T }) {
  return (
    <MessageBar tone="danger" role="alert">
      <p>{t(failure(error).key)}</p>
      <button type="button" className="btn btn-secondary" onClick={retry}>
        {t("master.retry")}
      </button>
    </MessageBar>
  );
}
export function TradeMaster({ preferences }: { preferences: Preferences }) {
  const t: T = (key) => label(preferences.language, key);
  // FAMA-02c (D842): the company lives in the address, so the app bar and links follow it.
  const [params, setParams] = useSearchParams();
  const setSelected = (code: string) => setParams({ company: code });
  const [kind, setKind] = useState<TradeKind>("tradeParty");
  const [search, setSearch] = useState("");
  const [guard, setGuard] = useState(idleGuard);
  useTradeLeaveGuard(guard, t("trade.discard"));
  const companies = useInfiniteQuery({
    queryKey: ["companies"],
    initialPageParam: "",
    refetchOnMount: true,
    queryFn: ({ pageParam, signal }) =>
      masterRequest(
        `/api/v1/companies?limit=100${pageParam ? `&cursor=${encodeURIComponent(pageParam)}` : ""}`,
        companiesPageSchema,
        { signal },
      ),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
  const rows = companies.data?.pages.flatMap((page) => page.items) ?? [];
  const company = activeCompany(rows, params.get("company"));
  return (
    <section className="page ui-master trade-master">
      <PageHeader
        title={t("trade.title")}
        context={
          <>
            <CompanySwitcher
              id="trade-company"
              label={t("master.company")}
              language={preferences.language}
              companies={rows}
              value={company?.code ?? ""}
              disabled={guard.open}
              onChange={(code) => {
                setSelected(code);
                setSearch("");
              }}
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
        {masterTeaching(preferences.language, t("trade.teaching"))}
      </TeachingTip>
      {companies.isPending && <p role="status">{t("master.loading")}</p>}
      {companies.isError && (
        <Notice error={companies.error} retry={() => void companies.refetch()} t={t} />
      )}
      <div className="filter-bar">
        <div className="field">
          <label htmlFor="trade-kind">{t("trade.kind")}</label>
          <select
            id="trade-kind"
            disabled={guard.open}
            value={kind}
            onChange={(event) => {
              const next = tradeKinds.find((value) => value === event.target.value);
              if (next) {
                setKind(next);
                setSearch("");
              }
            }}
          >
            {tradeKinds.map((value) => (
              <option key={value} value={value}>
                {t(`trade.${value}`)}
              </option>
            ))}
          </select>
        </div>
        <div className="field ui-master-search">
          <label htmlFor="trade-search">{t("trade.search")}</label>
          <input
            id="trade-search"
            maxLength={160}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </div>
      {company && (
        <TradePane
          key={`${company.code}:${kind}`}
          company={company}
          kind={kind}
          search={search}
          preferences={preferences}
          t={t}
          lock={setGuard}
        />
      )}
    </section>
  );
}
// TLIST-02: "Refresh list" never touches the editor, so it stays enabled while New is locked.
function PaneActions({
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
    <div className="ui-master-actions">
      <button
        type="button"
        className={`btn ${editing ? "btn-secondary" : "btn-primary"}`}
        disabled={editing}
        onClick={onNew}
      >
        {t("trade.new")}
      </button>
      <button type="button" className="btn btn-secondary" onClick={onRefresh}>
        {t("trade.listRefresh")}
      </button>
    </div>
  );
}
function TradePane({
  company,
  kind,
  search,
  preferences: { teaching, language },
  t,
  lock,
}: {
  company: CompanyDto;
  kind: TradeKind;
  search: string;
  preferences: Preferences;
  t: T;
  lock: (guard: EditorGuard) => void;
}) {
  const [editing, setEditing] = useState<TradeDto | null | undefined>();
  const { page, rows, refresh } = useTradePage(company, kind, search);
  // AI-31 (D1167 ④, D1123): one ✦ panel per pane; its row stays rendered while scrolled away.
  const { slot, view } = usePinnedRowPanel(company.code, rows);
  return (
    <>
      <PaneActions
        editing={editing !== undefined}
        onNew={() => setEditing(null)}
        onRefresh={refresh}
        t={t}
      />
      {page.isPending && <p role="status">{t("master.loading")}</p>}
      {page.isError && <Notice error={page.error} retry={() => void page.refetch()} t={t} />}
      <TradeTable
        kind={kind}
        rows={rows}
        view={view}
        editing={editing !== undefined}
        onEdit={setEditing}
        t={t}
        interpret={{ company, teaching, language, slot }}
      />
      {page.hasNextPage && (
        <button
          type="button"
          className="btn btn-secondary ui-master-more"
          disabled={page.isFetchingNextPage}
          onClick={() => void page.fetchNextPage()}
        >
          {t("master.loadMore")}
        </button>
      )}
      {editing !== undefined && (
        <TradeEditor
          key={editing ? `${editing.code}:${editing.revision}` : "new"}
          company={company}
          kind={kind}
          initial={editing}
          t={t}
          lock={lock}
          close={() => setEditing(undefined)}
        />
      )}
    </>
  );
}
