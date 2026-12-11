import {
  type ProvisionClaims,
  type ProvisionFigures,
  type ProvisionInput,
  type ProvisionTie,
  provisionsClaims,
} from "@erp/core/contracts/provisions";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { ProvisionsKey, ProvisionsText } from "./provisions-labels.ts";

type Shown = {
  claims: ProvisionClaims;
  figures: ProvisionFigures;
  language: Language;
  t: ProvisionsText;
};
type Row = readonly [label: ProvisionsKey, value: string];

/** The best estimate's label: recognised, disclosed as the financial effect, or neither. */
const estimateLabel = {
  recognise: "prov.figure.bestEstimate",
  disclose: "prov.figure.disclosed",
  none: "prov.figure.none",
} as const satisfies Record<ProvisionClaims["classification"], ProvisionsKey>;

/** A small two-column table of figures, named by the heading before it. */
function FigureTable({ id, rows, t }: { id: string; rows: readonly Row[]; t: ProvisionsText }) {
  return (
    <div className="card grid-wrap scroll-hint">
      <table className="grid prov-table" aria-labelledby={id}>
        <tbody>
          {rows.map(([label, value]) => (
            <tr key={label}>
              <th scope="row">{t(label)}</th>
              <td className="num">{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** C and the first year's interest: "not applicable" unless recognised, and no interest at n = 0. */
function discountRows({ claims, figures, language, t }: Shown): Row[] {
  const shown = (value: string) => decimalText(value, language);
  if (claims.classification !== "recognise")
    return [
      ["prov.figure.carrying", t("prov.notApplicable")],
      ["prov.figure.firstYearInterest", t("prov.notApplicable")],
    ];
  const interest = claims.undiscounted ? t("prov.undiscounted") : shown(figures.firstYearInterest);
  return [
    ["prov.figure.carrying", shown(figures.carrying)],
    ["prov.figure.firstYearInterest", interest],
  ];
}

/** Notes said only when `provisionsClaims` allows them (D1141 ⑤), each under its own table. */
function noteTexts({ claims, language, t }: Omit<Shown, "figures">) {
  const shown = (value: string) => decimalText(value, language);
  const { discounted, discountNoEffect, reimbursementAsset } = claims;
  const said = (notes: readonly (string | false | null)[]) =>
    notes.filter((note): note is string => typeof note === "string");
  return {
    discounting: said([
      discounted &&
        t("prov.note.discounted", {
          carrying: shown(discounted.carrying),
          interest: shown(discounted.firstYearInterest),
        }),
      discountNoEffect &&
        t("prov.note.discountNoEffect", {
          carrying: shown(discountNoEffect.carrying),
          interest: shown(discountNoEffect.firstYearInterest),
        }),
      claims.undiscounted && t("prov.note.undiscounted"),
    ]),
    reimbursement: said([
      reimbursementAsset && t("prov.note.asset", { asset: shown(reimbursementAsset) }),
      claims.reimbursementCapped && t("prov.note.capped"),
    ]),
  };
}

function Notes({ notes }: { notes: readonly string[] }) {
  return notes.map((note) => (
    <p key={note} className="prov-note">
      {note}
    </p>
  ));
}

/** The tier line, in the accent colour when a provision is recognised. */
function TierLine({ claims, t }: Pick<Shown, "claims" | "t">) {
  const tier = claims.classification;
  return (
    <p className={`prov-tier prov-tier-${tier}`}>
      {t(`prov.tier.${tier}`, { p: claims.likelihood })}
    </p>
  );
}

type ResultProps = {
  input: ProvisionInput;
  result: ProvisionFigures | ProvisionTie;
  language: Language;
  t: ProvisionsText;
};

/**
 * FAMA-48 (D1141): the tier, the best estimate with its basis, discounting and the reimbursement
 * asset, in the order the answer follows; a tie of the most likely outcome shows only its error.
 */
export function ProvisionsResult({ input, result, language, t }: ResultProps) {
  if (result.status === "tie")
    return (
      <p className="ui-error-text prov-tie" role="alert">
        {t("prov.tie")}
      </p>
    );
  const shown = { claims: provisionsClaims(input, result), figures: result, language, t };
  const notes = noteTexts(shown);
  const recognised = shown.claims.classification === "recognise";
  const asset = recognised
    ? decimalText(result.reimbursementAsset, language)
    : t("prov.notApplicable");
  const basisLabel = shown.claims.degenerateRange
    ? t("prov.basis.degenerate")
    : t(`prov.basis.${result.basis}`);
  return (
    <div className="prov-results-body">
      <TierLine {...shown} />
      <h4 id="prov-estimate-table">{t("prov.estimate")}</h4>
      <FigureTable
        id="prov-estimate-table"
        t={t}
        rows={[
          ["prov.basis", basisLabel],
          [estimateLabel[result.classification], decimalText(result.bestEstimate, language)],
        ]}
      />
      <h4 id="prov-discounting-table">{t("prov.discounting")}</h4>
      <FigureTable id="prov-discounting-table" t={t} rows={discountRows(shown)} />
      <Notes notes={notes.discounting} />
      <h4 id="prov-reimbursement-table">{t("prov.reimbursementTable")}</h4>
      <FigureTable
        id="prov-reimbursement-table"
        t={t}
        rows={[["prov.figure.reimbursementAsset", asset]]}
      />
      <Notes notes={notes.reimbursement} />
    </div>
  );
}
