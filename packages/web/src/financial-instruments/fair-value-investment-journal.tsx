import type {
  FvociEquityAccount,
  FvtplAccount,
  InvestmentEntry,
} from "@erp/core/contracts/fair-value-investment";
import { decimalText } from "../management/page-text.ts";
import type { Shown } from "./fair-value-investment-result.tsx";

type Entries = readonly InvestmentEntry<FvtplAccount | FvociEquityAccount>[];
type Props = Shown & {
  caption: "fvtplJournal" | "fvociJournal";
  entries: Entries;
};

/** One column's preview entries in order, one row per line, debits first; previewed only. */
function JournalTable({ caption, entries, language, t }: Props) {
  const amount = (value: string) => decimalText(value, language);
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid fair-value-investment-table">
        <caption>{t(`fairValueInvestment.${caption}`)}</caption>
        <thead>
          <tr>
            <th scope="col">{t("fairValueInvestment.column.step")}</th>
            <th scope="col">{t("fairValueInvestment.column.account")}</th>
            <th scope="col" className="num">
              {t("fairValueInvestment.column.debit")}
            </th>
            <th scope="col" className="num">
              {t("fairValueInvestment.column.credit")}
            </th>
          </tr>
        </thead>
        <tbody>
          {entries.flatMap((entry) =>
            entry.lines.map((line) => (
              <tr key={`${entry.step} ${line.side} ${line.account}`}>
                <th scope="row">{t(`fairValueInvestment.step.${entry.step}`)}</th>
                <td>{t(`fairValueInvestment.account.${line.account}`)}</td>
                <td className="num">{line.side === "debit" ? amount(line.amount) : ""}</td>
                <td className="num">{line.side === "credit" ? amount(line.amount) : ""}</td>
              </tr>
            )),
          )}
        </tbody>
      </table>
    </div>
  );
}

/** FAMA-35 (D1068): both columns' preview entries side by side; later periods are not previewed. */
export function FairValueInvestmentJournal({
  fvtplEntries,
  fvociEntries,
  ...shown
}: Shown & {
  fvtplEntries: Entries;
  fvociEntries: Entries;
}) {
  const { t } = shown;
  return (
    <section
      className="fair-value-investment-stack"
      aria-labelledby="fair-value-investment-journal"
    >
      <h4 id="fair-value-investment-journal">{t("fairValueInvestment.journal")}</h4>
      <div className="fair-value-investment-columns">
        <JournalTable caption="fvtplJournal" entries={fvtplEntries} {...shown} />
        <JournalTable caption="fvociJournal" entries={fvociEntries} {...shown} />
      </div>
      <p className="fair-value-investment-note">
        {t("fairValueInvestment.previewOnly")} {t("fairValueInvestment.otherPeriods")}
      </p>
    </section>
  );
}
