import { useState } from "react";
import { inventoryCountStateSchema } from "@erp/core/contracts/inventory-counts";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { Language } from "../../ui/index.ts";
import type { InventoryKey, InventoryText } from "../../ui/inventory-labels.ts";
import { Paged } from "../paged.tsx";
import { useCountList } from "./use-counts.ts";

export const statuses = inventoryCountStateSchema.options;
export const statusKey = (state: string) => `inv.count.status.${state}` as InventoryKey;
const numberColumns = ["inv.count.lines", "inv.count.differences"] as const;

type ListProps = {
  company: CompanyDto;
  language: Language;
  t: InventoryText;
  onOpen: (count: string) => void;
  onNew: () => void;
};

function StatusFilter({
  t,
  value,
  onChange,
}: {
  t: InventoryText;
  value: string;
  onChange: (status: string) => void;
}) {
  return (
    <div className="field">
      <label htmlFor="count-status">{t("tadj.status")}</label>
      <select id="count-status" value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">{t("business.all")}</option>
        {statuses.map((state) => (
          <option key={state} value={state}>
            {t(statusKey(state))}
          </option>
        ))}
      </select>
    </div>
  );
}

/** §16.12 list: newest first, 100 per page, filtered by status. */
export function CountList({ company, language, t, onOpen, onNew }: ListProps) {
  const [status, setStatus] = useState("");
  const { pages, rows } = useCountList(company.code, status);
  return (
    <section aria-labelledby="count-list-title">
      <div className="filter-bar">
        <StatusFilter t={t} value={status} onChange={setStatus} />
        <div className="actions">
          <button type="button" className="btn btn-primary" onClick={onNew}>
            {t("inv.count.new")}
          </button>
        </div>
      </div>
      <h3 id="count-list-title">{t("inv.tab.counts")}</h3>
      <Paged
        language={language}
        loading={t("master.loading")}
        pages={pages}
        rowCount={rows.length}
        empty={t("inv.count.empty")}
      >
        <div className="grid-wrap">
          <table className="grid" aria-labelledby="count-list-title">
            <thead>
              <tr>
                <th scope="col">{t("inv.count.number")}</th>
                <th scope="col">{t("inv.count.countDate")}</th>
                <th scope="col">{t("tadj.status")}</th>
                {numberColumns.map((key) => (
                  <th key={key} scope="col" className="num">
                    {t(key)}
                  </th>
                ))}
                <th scope="col">{t("inv.count.accountingDate")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.countId}>
                  <td>
                    <button type="button" className="cell-link" onClick={() => onOpen(row.countId)}>
                      {row.number}
                    </button>
                  </td>
                  <td>{row.countDate}</td>
                  <td>{t(statusKey(row.state))}</td>
                  <td className="num">{row.lineCount}</td>
                  <td className="num">{row.differenceCount}</td>
                  <td>{row.accountingDate ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Paged>
    </section>
  );
}
