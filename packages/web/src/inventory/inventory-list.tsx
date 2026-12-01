import type { InventoryBalanceDto } from "@erp/core/contracts/inventory";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { Language } from "../ui/index.ts";
import { FastTab } from "../ui/components/index.tsx";
import type { InventoryText } from "../ui/inventory-labels.ts";
import { formatMinor } from "../reports-data.ts";
import { formatAverageCost, formatMicros } from "./inventory-format.ts";
import { type PageState, Paged } from "./paged.tsx";

type ListProps = {
  company: CompanyDto;
  language: Language;
  t: InventoryText;
  asOf: string;
  filtered: boolean;
  pages: PageState;
  rows: readonly InventoryBalanceDto[];
  onOpen: (product: string) => void;
};

type RowProps = Pick<ListProps, "company" | "language" | "t" | "onOpen"> & {
  row: InventoryBalanceDto;
};

function InventoryRow({ company, language, t, onOpen, row }: RowProps) {
  return (
    <tr>
      <td>
        <button
          type="button"
          className="cell-link"
          aria-haspopup="dialog"
          aria-label={`${t("inv.open")} ${row.product}`}
          data-product={row.product}
          onClick={() => onOpen(row.product)}
        >
          {row.product}
        </button>
      </td>
      <td>{row.name}</td>
      <td className="num">{formatMicros(row.quantityMicros, language)}</td>
      <td className="num">{formatMinor(row.valueMinor, language, company.scale)}</td>
      <td className="num">
        {formatAverageCost(row.valueMinor, row.quantityMicros, language, company.scale)}
      </td>
    </tr>
  );
}

function InventoryTable(props: Omit<ListProps, "asOf" | "filtered" | "pages">) {
  const { t, rows } = props;
  return (
    <div className="grid-wrap">
      <table className="grid inventory-list" aria-label={t("inv.list")}>
        <thead>
          <tr>
            <th scope="col">{t("inv.product")}</th>
            <th scope="col">{t("inv.name")}</th>
            <th scope="col" className="num">
              {t("inv.quantity")}
            </th>
            <th scope="col" className="num">
              {t("inv.value")}
            </th>
            <th scope="col" className="num">
              {t("inv.averageCost")}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <InventoryRow key={row.product} {...props} row={row} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Stock products with on-hand quantity, value and average unit cost, 100 per page. */
export function InventoryList({ asOf, filtered, pages, ...table }: ListProps) {
  const { t, language, rows } = table;
  return (
    <FastTab
      id="inv-list"
      title={t("inv.list")}
      summary={asOf ? t("inv.listAsOf", { day: asOf }) : t("inv.listNow")}
    >
      <Paged
        language={language}
        loading={t("master.loading")}
        pages={pages}
        rowCount={rows.length}
        empty={t(filtered ? "inv.listEmptyFiltered" : "inv.listEmpty")}
      >
        <InventoryTable {...table} />
      </Paged>
    </FastTab>
  );
}
