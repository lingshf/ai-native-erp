import type { CompanyDto } from "@erp/core/contracts/master-data";
import { VirtualRows } from "../journals/virtual-rows.tsx";
import { Badge } from "../ui/components/index.tsx";
import type { TradeReportFxText } from "../ui/trade-report-fx-labels.ts";
import { AccountingTotal } from "./accounting-total.tsx";
import { CurrencyKpis } from "./currency-kpis.tsx";
import { ageingTone } from "./report-query.ts";
import type { Money, T } from "./types.ts";
import type { CompanyReportsState } from "./use-company-reports.ts";
type Totals = NonNullable<CompanyReportsState["totals"]>;
type OpenItem = CompanyReportsState["rows"][number];
const COLUMNS = [
  "document",
  "kind",
  "party",
  "net",
  "tax",
  "gross",
  "due",
  "days",
  "ageing",
  "version",
] as const;
export function OpenItemsView({
  state,
  totals,
  company,
  t,
  fx,
  money,
}: {
  state: CompanyReportsState;
  totals: Totals;
  company: CompanyDto;
  t: T;
  fx: TradeReportFxText;
  money: Money;
}) {
  const { view, month, page, rows, dirty, openItem } = state;
  // FX-13a (D828): accounting-currency amounts appear only once a foreign currency does.
  const accounting = totals.some((group) => group.currency !== company.currency)
    ? company.currency
    : undefined;
  const header = COLUMNS.map((key) => t(`trpt.${key}`));
  if (accounting)
    header.splice(COLUMNS.indexOf("gross") + 1, 0, fx("trpt.fx.accounting", accounting));
  const total = page.data?.pages[0]?.accountingTotal;
  return (
    <>
      {totals.length > 1 && total && <AccountingTotal total={total} fx={fx} money={money} />}
      {totals.map((group) => (
        <CurrencyKpis
          key={group.currency}
          group={group}
          labelled={totals.length > 1}
          accounting={accounting}
          t={t}
          fx={fx}
          money={money}
        />
      ))}
      <div className="card trpt-items">
        <header>
          <h3>{t(view === "ageing" ? "trpt.ageing" : "trpt.openItems")}</h3>
          <span className="summary">
            {month ? page.data?.pages[0]?.asOf : t("trpt.current")} · {company.currency}
          </span>
        </header>
        <VirtualRows
          items={rows}
          title={t(view === "ageing" ? "trpt.ageing" : "trpt.openItems")}
          header={header}
          render={(row) => (
            <OpenItemCells
              row={row}
              accounting={accounting}
              dirty={dirty}
              openItem={openItem}
              t={t}
              money={money}
            />
          )}
        />
        {rows.length === 0 && <p className="empty-state">{t("trpt.empty")}</p>}
        {page.hasNextPage && (
          <button
            type="button"
            className="btn btn-secondary trpt-more"
            disabled={page.isFetchingNextPage}
            onClick={() => void page.fetchNextPage()}
          >
            {t("master.loadMore")}
          </button>
        )}
      </div>
    </>
  );
}
function OpenItemCells({
  row,
  accounting,
  dirty,
  openItem,
  t,
  money,
}: {
  row: OpenItem;
  accounting: string | undefined;
  dirty: boolean;
  openItem: (documentId: string) => void;
  t: T;
  money: Money;
}) {
  return (
    <>
      <td>
        <button
          type="button"
          className="cell-link"
          disabled={dirty}
          onClick={() => openItem(row.documentId)}
        >
          {row.externalNo}
        </button>
      </td>
      <td>
        {row.side} · {t(`trpt.${row.kind}`)}
      </td>
      <td>{row.party}</td>
      <td className="num">{money(row.remainingNetMinor, row.currency)}</td>
      <td className="num">{money(row.remainingTaxMinor, row.currency)}</td>
      <td className="num strong">{money(row.remainingGrossMinor, row.currency)}</td>
      {accounting && <td className="num">{money(row.remainingAccGrossMinor, accounting)}</td>}
      <td>{row.dueDate ?? t("trpt.none")}</td>
      <td className="num">{row.overdueDays ?? t("trpt.none")}</td>
      <td>
        {row.ageingBucket ? (
          <Badge tone={ageingTone(row.ageingBucket)}>{t(`trpt.${row.ageingBucket}`)}</Badge>
        ) : (
          t("trpt.none")
        )}
      </td>
      <td>
        {row.version} / {row.currentVersion}
      </td>
    </>
  );
}
