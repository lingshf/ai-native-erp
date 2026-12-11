import {
  type ProfitAppropriationClaims,
  type ProfitAppropriationEntry,
  type ProfitAppropriationFigures,
  profitAppropriationClaims,
} from "@erp/core/contracts/profit-appropriation";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { ProfitAppropriationText } from "./profit-appropriation-labels.ts";

type Shown = { result: ProfitAppropriationFigures; language: Language; t: ProfitAppropriationText };

/** D994's steps in order; each amount is shown with its one-line basis. */
const steps = [
  "lossRecovered",
  "appropriationBase",
  "statutoryReserve",
  "discretionaryReserve",
  "distributable",
  "availableToInvestors",
  "dividends",
  "endingRetained",
] as const satisfies readonly (keyof ProfitAppropriationFigures)[];
type Step = (typeof steps)[number];

/** The notes a step carries; each is an icon and words, never colour alone. */
function stepFlags(
  { result, language, t }: Shown,
  claims: ProfitAppropriationClaims,
  step: Step,
): string[] {
  const flags: Record<Step, [boolean, () => string][]> = {
    lossRecovered: [[claims.lossRecovered, () => t("appropriation.flag.lossRecovered")]],
    appropriationBase: [],
    statutoryReserve: [
      [
        result.statutoryCapped,
        () => t("appropriation.flag.capped", { room: decimalText(result.statutoryRoom, language) }),
      ],
      [claims.statutoryReachesCap, () => t("appropriation.flag.reachesCap")],
    ],
    discretionaryReserve: [[result.discretionaryLimited, () => t("appropriation.flag.limited")]],
    distributable: [],
    availableToInvestors: [[claims.unrecoveredLoss, () => t("appropriation.flag.unrecovered")]],
    dividends: [],
    endingRetained: [],
  };
  return flags[step].filter(([shown]) => shown).map(([, text]) => text());
}

/** The steps table: item and basis, then the amount with any note below it. */
function StepsTable(shown: Shown) {
  const { result, language, t } = shown;
  const claims = profitAppropriationClaims(result);
  return (
    <div className="card grid-wrap scroll-hint appropriation-steps">
      <table className="grid appropriation-table">
        <caption>{t("appropriation.stepsTable")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("appropriation.column.item")}</th>
            <th scope="col" className="num">
              {t("appropriation.column.amount")}
            </th>
          </tr>
        </thead>
        <tbody>
          {steps.map((step) => (
            <tr key={step}>
              <th scope="row">
                {t(`appropriation.row.${step}`)}
                <span className="appropriation-note appropriation-basis">
                  {t(`appropriation.row.${step}Basis`)}
                </span>
              </th>
              <td className="num">
                <span>{decimalText(result[step], language)}</span>
                {stepFlags(shown, claims, step).map((flag) => (
                  <span key={flag} className="appropriation-flag">
                    <span aria-hidden="true">⚑ </span>
                    {flag}
                  </span>
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** One entry's lines; the entry's name heads its first line so every row reads on its own. */
function EntryRows({
  entry,
  language,
  t,
}: { entry: ProfitAppropriationEntry } & Omit<Shown, "result">) {
  const amount = (value: string | null) => (value === null ? "" : decimalText(value, language));
  return entry.lines.map((line, index) => (
    <tr key={`${entry.kind} ${line.account}`}>
      <th scope="row">{index === 0 ? t(`appropriation.entry.${entry.kind}`) : ""}</th>
      <td className={line.credit === null ? undefined : "appropriation-credit"}>
        {t(`appropriation.account.${line.account}`)}
      </td>
      <td className="num">{amount(line.debit)}</td>
      <td className="num">{amount(line.credit)}</td>
    </tr>
  ));
}

/** The entries preview; at 390 px it scrolls in its own frame with the entry column held. */
function EntriesTable({ result, language, t }: Shown) {
  const columns = ["account", "debit", "credit"] as const;
  return (
    <section className="appropriation-stack" aria-labelledby="appropriation-entries">
      <h4 id="appropriation-entries">{t("appropriation.entries")}</h4>
      <div className="card grid-wrap scroll-hint appropriation-entries">
        <table className="grid appropriation-table">
          <caption>{t("appropriation.entriesTable")}</caption>
          <thead>
            <tr>
              <th scope="col">{t("appropriation.column.entry")}</th>
              {columns.map((column) => (
                <th key={column} scope="col" className={column === "account" ? undefined : "num"}>
                  {t(`appropriation.column.${column}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {result.entries.map((entry) => (
              <EntryRows key={entry.kind} entry={entry} language={language} t={t} />
            ))}
          </tbody>
        </table>
      </div>
      <p className="appropriation-note">{t("appropriation.previewOnly")}</p>
    </section>
  );
}

/** FAMA-25 (D994): the steps, then the entries preview; teaching mode adds the principles. */
export function ProfitAppropriationResult({ teaching, ...shown }: Shown & { teaching: boolean }) {
  const { t } = shown;
  return (
    <>
      <StepsTable {...shown} />
      <EntriesTable {...shown} />
      {teaching && (
        <section className="card appropriation-stack" aria-labelledby="appropriation-principles">
          <h4 id="appropriation-principles">{t("appropriation.principlesTitle")}</h4>
          <p>{t("appropriation.principlesLoss")}</p>
          <p>{t("appropriation.principlesReserves")}</p>
          <p>{t("appropriation.principlesRetained")}</p>
        </section>
      )}
    </>
  );
}
