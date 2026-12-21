import {
  type BusinessCombinationFigures,
  type BusinessCombinationInput,
  businessCombinationClaimFigures,
  businessCombinationClaimInputs,
  businessCombinationClaimText,
  businessCombinationTeaching,
} from "@erp/core/contracts/business-combination";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { BusinessCombinationEntries } from "./business-combination-entries.tsx";
import type {
  BusinessCombinationKey,
  BusinessCombinationText,
} from "./business-combination-labels.ts";

type Shown = { result: BusinessCombinationFigures; language: Language; t: BusinessCombinationText };
type Line = readonly [BusinessCombinationKey, string | null];

/** The seven teaching simplifications, in the spec's order, shown under the claims. */
const notes = [
  "bcm.note.cash",
  "bcm.note.once",
  "bcm.note.book",
  "bcm.note.consolidated",
  "bcm.note.nci",
  "bcm.note.allFields",
  "bcm.note.tax",
] as const satisfies readonly BusinessCombinationKey[];

/**
 * One two-column table: a row label and its amount. An amount stays on one line (rule 28); a
 * label wraps between words only.
 */
function ValueTable({
  title,
  lines,
  ...shown
}: Shown & { title: BusinessCombinationKey; lines: readonly Line[] }) {
  const { language, t } = shown;
  return (
    <>
      <h4>{t(title)}</h4>
      <div className="card grid-wrap scroll-hint">
        <table className="grid bcm-table" aria-label={t(title)}>
          <thead>
            <tr>
              <th scope="col">{t("bcm.item")}</th>
              <th scope="col" className="num">
                {t("bcm.value")}
              </th>
            </tr>
          </thead>
          <tbody>
            {lines.map(([key, value]) => (
              <tr key={key}>
                <th scope="row">{t(key)}</th>
                <td className="num">{decimalText(value ?? "", language)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** Not under common control: C, SF, GW, BG and NCI; under it: SB, C, D, KR, RE and KA. */
function Measurement({ consideration, ...shown }: Shown & { consideration: string }) {
  const { result } = shown;
  if (result.controlType === "nonCommon") {
    const lines: Line[] = [
      ["bcm.row.cost", consideration],
      ["bcm.row.fairShare", result.fairShare],
      ["bcm.row.goodwill", result.goodwill],
      ["bcm.row.bargainGain", result.bargainGain],
      ["bcm.row.nonControllingInterest", result.nonControllingInterest],
    ];
    return <ValueTable {...shown} title="bcm.costTable" lines={lines} />;
  }
  const lines: Line[] = [
    ["bcm.row.bookShare", result.bookShare],
    ["bcm.row.paid", consideration],
    ["bcm.row.difference", result.difference],
    ["bcm.row.premiumReduced", result.premiumReduced],
    ["bcm.row.retainedReduced", result.retainedReduced],
    ["bcm.row.premiumAdded", result.premiumAdded],
  ];
  return <ValueTable {...shown} title="bcm.initialTable" lines={lines} />;
}

/**
 * FAMA-79 (D1315): the type's table, the combination-date entry, then the claim sentences — the
 * type and its measurement basis, then where the difference goes — the fixed teaching paragraph and
 * the seven fixed notes. The
 * sentences are the shared wording chosen only by `result.claims` (S63 rules 23, 27, 31).
 */
export function BusinessCombinationResult({
  input,
  ...shown
}: Shown & { input: BusinessCombinationInput }) {
  const { result, language, t } = shown;
  const inputs = businessCombinationClaimInputs(input);
  const format = (value: string) => decimalText(value, language);
  const figures = businessCombinationClaimFigures(result, inputs, format);
  const sentences = businessCombinationClaimText(language, result.claims, figures);
  return (
    <div className="bcm-results-body">
      <Measurement {...shown} consideration={inputs.consideration} />
      <BusinessCombinationEntries entries={result.entries} language={language} t={t} />
      {sentences.map((sentence) => (
        <p key={sentence} className="bcm-claim">
          {sentence}
        </p>
      ))}
      <p className="bcm-note">
        {businessCombinationTeaching(language).join(language === "zh" ? "" : " ")}
      </p>
      <ul className="bcm-note bcm-notes">
        {notes.map((key) => (
          <li key={key}>{t(key)}</li>
        ))}
      </ul>
    </div>
  );
}
