import type { BusinessCombinationEntry } from "@erp/core/contracts/business-combination";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { BusinessCombinationText } from "./business-combination-labels.ts";

type Props = {
  entries: readonly BusinessCombinationEntry[];
  language: Language;
  t: BusinessCombinationText;
};

const columns = ["side", "account", "amount"] as const;

/**
 * FAMA-79 (D1315): the combination-date entry, shown only and never posted — debit or credit, the
 * account and the amount, in the core's order with its zero share-premium or retained-earnings
 * lines already left out. At 390 px it scrolls in its own frame (rule 28).
 */
export function BusinessCombinationEntries({ entries, language, t }: Props) {
  return (
    <>
      <h4>{t("bcm.entryTable")}</h4>
      <div className="card grid-wrap scroll-hint">
        <table className="grid bcm-entry-table" aria-label={t("bcm.entryTable")}>
          <thead>
            <tr>
              {columns.map((key) => (
                <th key={key} scope="col" className={key === "amount" ? "num" : undefined}>
                  {t(`bcm.col.${key}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {entries.map(({ side, account, amount }) => (
              <tr key={`${side} ${account}`}>
                <td>{t(`bcm.side.${side}`)}</td>
                <th scope="row" className="bcm-account">
                  {t(`bcm.account.${account}`)}
                </th>
                <td className="num">{decimalText(amount, language)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
