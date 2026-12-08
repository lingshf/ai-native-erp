import type { EquityMethodField } from "@erp/core/contracts/equity-method";
import type { Language } from "../ui/labels.ts";
import { Field } from "./equity-method-field.tsx";
import type { EquityMethodText } from "./equity-method-labels.ts";
import type { EquityMethodState } from "./use-equity-method.ts";

type Props = { state: EquityMethodState; language: Language; t: EquityMethodText };

const blocks = [
  ["acquisition", ["cost", "investeeFairNetAssets", "ownershipPercent"]],
  ["year", ["investeeNetIncome", "investeeOci", "investeeDividends"]],
] as const satisfies readonly (readonly [string, readonly EquityMethodField[]])[];

/** One group of fields: the acquisition, or this year's figures at the investee. */
function Block({
  name,
  fields,
  state,
  language,
  t,
}: Props & { name: (typeof blocks)[number][0]; fields: readonly EquityMethodField[] }) {
  return (
    <fieldset className="equity-method-block">
      <legend>{t(`equityMethod.block.${name}`)}</legend>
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
    </fieldset>
  );
}

const assumptions = ["influence", "fairValue", "scope", "order", "loss"] as const;

/** D1042's assumptions, listed on the page. */
function Assumptions({ t }: { t: EquityMethodText }) {
  return (
    <div className="equity-method-note">
      <p>{t("equityMethod.assumptionsTitle")}</p>
      <ul>
        {assumptions.map((key) => (
          <li key={key}>{t(`equityMethod.assumption.${key}`)}</li>
        ))}
      </ul>
    </div>
  );
}

/** FAMA-30 (D1042): the assumptions, the acquisition and the year's fields, and the FA-12 sample. */
export function EquityMethodInputsCard(props: Props) {
  const { state, t } = props;
  return (
    <section className="card equity-method-inputs" aria-labelledby="equity-method-inputs">
      <h3 id="equity-method-inputs">{t("equityMethod.inputs")}</h3>
      <Assumptions t={t} />
      {blocks.map(([name, fields]) => (
        <Block key={name} name={name} fields={fields} {...props} />
      ))}
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("equityMethod.sample")}
        </button>
      </div>
    </section>
  );
}
