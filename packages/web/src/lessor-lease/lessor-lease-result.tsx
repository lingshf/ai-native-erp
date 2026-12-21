import {
  type LessorLeaseFigures,
  type LessorLeaseInput,
  type LessorLeaseRuleCode,
  lessorLeaseClaimFigures,
  lessorLeaseClaimInputs,
  lessorLeaseClaimText,
  lessorLeaseDetailText,
  lessorLeaseTeaching,
} from "@erp/core/contracts/lessor-lease";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { LessorLeaseKey, LessorLeaseText } from "./lessor-lease-labels.ts";
import { LessorLeaseSchedule } from "./lessor-lease-schedule.tsx";

type Shown = { result: LessorLeaseFigures; language: Language; t: LessorLeaseText };
type Line = readonly [LessorLeaseKey, string, boolean];

/**
 * One two-column table: a row label and its value. An amount stays on one line (rule 28); a
 * label wraps between words only.
 */
function ValueTable({
  title,
  head,
  lines,
  t,
}: {
  title: LessorLeaseKey;
  head: LessorLeaseKey;
  lines: readonly Line[];
  t: LessorLeaseText;
}) {
  return (
    <>
      <h4>{t(title)}</h4>
      <div className="card grid-wrap scroll-hint">
        <table className="grid ll-table" aria-label={t(title)}>
          <thead>
            <tr>
              <th scope="col">{t("ll.item")}</th>
              <th scope="col" className="num">
                {t(head)}
              </th>
            </tr>
          </thead>
          <tbody>
            {lines.map(([key, value, amount]) => (
              <tr key={key}>
                <th scope="row">{t(key)}</th>
                <td className={amount ? "num" : undefined}>{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** The classification table's five rows: PVp, FV, both tests and the classification, in words. */
function classificationLines({ result, language, t }: Shown): Line[] {
  const amount = (value: string) => decimalText(value, language);
  return [
    ["ll.row.receiptsPresentValue", amount(result.receiptsPresentValue), true],
    ["ll.row.fairValue", amount(result.fairValue), true],
    ["ll.row.term", t(`ll.test.${result.claims.term}`), false],
    ["ll.row.presentValue", t(`ll.test.${result.claims.presentValue}`), false],
    ["ll.row.classification", t(`ll.class.${result.classification}`), false],
  ];
}

/** A finance lease's investment and schedule, or an operating lease's rental income. */
function Measurement({ rent, ...shown }: Shown & { rent: string }) {
  const { result, language, t } = shown;
  const amount = (value: string) => decimalText(value, language);
  const { grossInvestment, netInvestment, unearnedFinanceIncome } = result;
  if (grossInvestment === null || netInvestment === null || unearnedFinanceIncome === null) {
    const lines: Line[] = [
      ["ll.row.rent", amount(rent), true],
      ["ll.row.totalRentalIncome", amount(result.totalRentalIncome), true],
    ];
    return <ValueTable title="ll.rental" head="ll.amount" lines={lines} t={t} />;
  }
  const lines: Line[] = [
    ["ll.row.grossInvestment", amount(grossInvestment), true],
    ["ll.row.netInvestment", amount(netInvestment), true],
    ["ll.row.unearnedFinanceIncome", amount(unearnedFinanceIncome), true],
  ];
  return (
    <>
      <ValueTable title="ll.investment" head="ll.amount" lines={lines} t={t} />
      <h4>{t("ll.schedule")}</h4>
      <LessorLeaseSchedule
        schedule={result.schedule}
        interestTotal={unearnedFinanceIncome}
        receiptTotal={result.totalRentalIncome}
        language={language}
        t={t}
      />
    </>
  );
}

/**
 * FAMA-75 (D1309): the classification table, then the investment and its schedule or the rental
 * income, then the claim sentences — the term test, the present-value test — and the detail
 * sentence, then the fixed teaching paragraph and the note pointing to the lessee's page. The
 * sentences are the shared wording chosen only by `result.claims` (S63 rules 23, 27, 31).
 */
export function LessorLeaseResult({ input, ...shown }: Shown & { input: LessorLeaseInput }) {
  const { result, language, t } = shown;
  const inputs = lessorLeaseClaimInputs(input);
  const figures = lessorLeaseClaimFigures(result, inputs, (value) => decimalText(value, language));
  const sentences = [
    ...lessorLeaseClaimText(language, result.claims, figures),
    lessorLeaseDetailText(language, result.classification, figures),
  ];
  return (
    <div className="ll-results-body">
      <ValueTable
        title="ll.classificationTable"
        head="ll.value"
        lines={classificationLines(shown)}
        t={t}
      />
      <Measurement {...shown} rent={inputs.rent} />
      {sentences.map((sentence) => (
        <p key={sentence} className="ll-claim">
          {sentence}
        </p>
      ))}
      <p className="ll-note">{lessorLeaseTeaching(language).join(language === "zh" ? "" : " ")}</p>
      <p className="ll-note ll-lessee">{t("ll.lessee")}</p>
    </div>
  );
}

/** D1309: the broken whole-set rule, shown instead of the result. */
export function LessorLeaseRules({
  rules,
  t,
}: {
  rules: readonly LessorLeaseRuleCode[];
  t: LessorLeaseText;
}) {
  return (
    <ul className="ll-rules">
      {rules.map((code) => (
        <li key={code}>{t(`ll.rule.${code}`)}</li>
      ))}
    </ul>
  );
}
