import { useState } from "react";
import type { TaxStatementPreviewDto } from "@erp/core/contracts/tax-settlement";
import type { TaxPage } from "./tax-parts.tsx";

const GROUPS_PER_PAGE = 100;
type Group = TaxStatementPreviewDto["groups"][number];

/** The preview's groups, 100 a page: account | dimensions | details | debit | credit (§7). */
export function GroupTable({ page, groups }: { page: TaxPage; groups: readonly Group[] }) {
  const { t, money } = page;
  const [index, setIndex] = useState(0);
  const last = Math.max(0, Math.ceil(groups.length / GROUPS_PER_PAGE) - 1);
  const shown = groups.slice(index * GROUPS_PER_PAGE, (index + 1) * GROUPS_PER_PAGE);
  return (
    <>
      <table aria-label={t("tax.preview.groups")}>
        <thead>
          <tr>
            <th scope="col">{t("tax.account")}</th>
            <th scope="col">{t("tax.dimensions")}</th>
            <th scope="col">{t("tax.details")}</th>
            <th scope="col">{t("tax.debit")}</th>
            <th scope="col">{t("tax.credit")}</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((group) => (
            <tr key={group.groupNo}>
              <td>{group.account}</td>
              <td>
                {Object.entries(group.dimensions)
                  .map(([name, value]) => `${name}=${value}`)
                  .join(", ")}
              </td>
              <td>{group.detailCount}</td>
              <td>{group.netMinor > 0 ? money(group.netMinor) : ""}</td>
              <td>{group.netMinor < 0 ? money(-group.netMinor) : ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {last > 0 && (
        <div className="ui-form-actions">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={index === 0}
            onClick={() => setIndex(index - 1)}
          >
            {t("tax.previousPage")}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={index === last}
            onClick={() => setIndex(index + 1)}
          >
            {t("tax.nextPage")}
          </button>
        </div>
      )}
    </>
  );
}
