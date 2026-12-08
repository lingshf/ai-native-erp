import type {
  ConsolidationAcquisition,
  ConsolidationEliminationField,
} from "@erp/core/contracts/consolidation-elimination";
import type { Language } from "../ui/labels.ts";
import { decimalText } from "../management/page-text.ts";
import { Field } from "./consolidation-field.tsx";
import type { ConsolidationText } from "./consolidation-labels.ts";
import type { ConsolidationState } from "./use-consolidation-elimination.ts";

type Props = { state: ConsolidationState; language: Language; t: ConsolidationText };

const blocks = [
  ["acquisition", ["cost", "ownershipPercent", "subsidiaryOpeningEquity"]],
  ["year", ["subsidiaryNetIncome", "subsidiaryDividends"]],
  ["group", ["parentOwnIncome", "intraSales", "intraCost", "unsoldPercent"]],
] as const satisfies readonly (readonly [string, readonly ConsolidationEliminationField[]])[];

const measured = ["share", "goodwill", "nciAtAcquisition"] as const;

/** S, goodwill and the non-controlling interest on acquisition, shown beside the acquisition fields. */
export function InitialMeasurement({
  acquisition,
  language,
  t,
}: {
  acquisition: ConsolidationAcquisition;
  language: Language;
  t: ConsolidationText;
}) {
  const values = {
    share: acquisition.shareOfNetAssets,
    goodwill: acquisition.goodwill,
    nciAtAcquisition: acquisition.nciAtAcquisition,
  };
  return (
    <section className="consolidation-initial" aria-labelledby="consolidation-initial">
      <h4 id="consolidation-initial">{t("consolidation.initial")}</h4>
      <dl className="consolidation-summary">
        {measured.map((key) => (
          <div key={key}>
            <dt>{t(`consolidation.${key}`)}</dt>
            <dd className="num">{decimalText(values[key], language)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** One group of fields; the acquisition group also shows the initial measurement once it can. */
function Block({
  name,
  fields,
  state,
  language,
  t,
}: Props & { name: (typeof blocks)[number][0]; fields: readonly ConsolidationEliminationField[] }) {
  return (
    <fieldset className="consolidation-block">
      <legend>{t(`consolidation.block.${name}`)}</legend>
      {fields.map((field) => (
        <Field
          key={field}
          field={field}
          value={state.inputs[field]}
          code={state.issues.get(field)}
          language={language}
          t={t}
          onChange={(value) => state.setField(field, value)}
        />
      ))}
      {name === "acquisition" && state.acquisition && (
        <InitialMeasurement acquisition={state.acquisition} language={language} t={t} />
      )}
    </fieldset>
  );
}

const assumptions = ["control", "fairValue", "costMethod", "intraGroup", "equity"] as const;

/** D1046's assumptions, listed on the page. */
function Assumptions({ t }: { t: ConsolidationText }) {
  return (
    <div className="consolidation-note">
      <p>{t("consolidation.assumptionsTitle")}</p>
      <ul>
        {assumptions.map((key) => (
          <li key={key}>{t(`consolidation.assumption.${key}`)}</li>
        ))}
      </ul>
    </div>
  );
}

/** FAMA-31 (D1046): the assumptions, the three groups of fields and the FA-13 sample. */
export function ConsolidationInputsCard(props: Props) {
  const { state, t } = props;
  return (
    <section className="card consolidation-inputs" aria-labelledby="consolidation-inputs">
      <h3 id="consolidation-inputs">{t("consolidation.inputs")}</h3>
      <Assumptions t={t} />
      {blocks.map(([name, fields]) => (
        <Block key={name} name={name} fields={fields} {...props} />
      ))}
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("consolidation.sample")}
        </button>
      </div>
    </section>
  );
}
