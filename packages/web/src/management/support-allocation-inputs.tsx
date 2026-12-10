import type { Language } from "../ui/labels.ts";
import { DecimalInput, departmentLabel } from "./support-allocation-field.tsx";
import type { SupportText } from "./support-allocation-labels.ts";
import type { ServiceRow, ShareKind, SupportAllocationState } from "./use-support-allocation.ts";

type Shown = { state: SupportAllocationState; language: Language; t: SupportText };

/** The departments a row serves: every other support department, then every production one. */
function shareCells(state: SupportAllocationState, row: ServiceRow, index: number) {
  const { services, production } = state.form;
  return [
    ...services.flatMap((other, j) =>
      j === index
        ? []
        : [{ kind: "toServices" as ShareKind, j, to: departmentLabel(`S${j + 1}`, other.name) }],
    ),
    ...production.map((dept, k) => ({
      kind: "toProduction" as ShareKind,
      j: k,
      to: departmentLabel(`P${k + 1}`, dept.name),
    })),
  ].map((cell) => ({ ...cell, value: row[cell.kind][cell.j] ?? "" }));
}

/** One support department: name (page only), cost, its shares, the row's problem and its buttons. */
function ServiceFields({
  row,
  index,
  state,
  language,
  t,
}: Shown & { row: ServiceRow; index: number }) {
  const id = `support-s${index}`;
  const code = `S${index + 1}`;
  const from = departmentLabel(code, row.name);
  const issue = (path: string) => state.issues.get(`services.${index}${path}`);
  const rowIssue = issue("");
  return (
    <fieldset className="support-row">
      <legend>{from}</legend>
      <div className="support-field">
        <label htmlFor={`${id}-name`}>{t("support.field.name")}</label>
        <input
          id={`${id}-name`}
          maxLength={20}
          value={row.name}
          onChange={(event) => state.setService(row.id, "name", event.target.value)}
        />
      </div>
      <DecimalInput
        id={`${id}-cost`}
        label={t("support.field.cost")}
        kind="cost"
        value={row.cost}
        code={issue(".cost")}
        language={language}
        t={t}
        onChange={(value) => state.setService(row.id, "cost", value)}
      />
      {shareCells(state, row, index).map(({ kind, j, to, value }) => (
        <DecimalInput
          key={`${kind}-${j}`}
          id={`${id}-${kind}-${j}`}
          label={t("support.field.share", { from, to })}
          kind="share"
          value={value}
          code={issue(`.${kind}.${j}`)}
          language={language}
          t={t}
          onChange={(typed) => state.setShare(row.id, kind, j, typed)}
        />
      ))}
      {rowIssue && (
        <p className="ui-error-text support-row-issue" role="alert">
          {t(`support.issue.${rowIssue}`, { code: from })}
        </p>
      )}
      <div className="support-row-actions">
        {index > 0 && (
          <button
            type="button"
            className="btn btn-secondary"
            aria-label={t("support.moveUpLabel", { code: from })}
            onClick={() => state.moveUp(index)}
          >
            {t("support.moveUp")}
          </button>
        )}
        <button
          type="button"
          className="btn btn-secondary"
          disabled={!state.canRemoveService}
          onClick={() => state.removeService(index)}
        >
          {t("support.remove", { code: from })}
        </button>
      </div>
    </fieldset>
  );
}

/** The production departments: a name each (page only); their shares are on the support rows. */
function ProductionFields({ state, t }: Omit<Shown, "language">) {
  return (
    <section className="support-departments" aria-labelledby="support-production">
      <h4 id="support-production">{t("support.production")}</h4>
      {state.form.production.map((dept, k) => {
        const code = departmentLabel(`P${k + 1}`, dept.name);
        return (
          <fieldset key={dept.id} className="support-row">
            <legend>{code}</legend>
            <div className="support-field">
              <label htmlFor={`support-p${k}-name`}>{t("support.field.name")}</label>
              <input
                id={`support-p${k}-name`}
                maxLength={20}
                value={dept.name}
                onChange={(event) => state.setProduction(dept.id, event.target.value)}
              />
            </div>
            <div className="support-row-actions">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={!state.canRemoveProduction}
                onClick={() => state.removeProduction(k)}
              >
                {t("support.remove", { code })}
              </button>
            </div>
          </fieldset>
        );
      })}
    </section>
  );
}

/** FAMA-42 (D1120): two or three support departments in step-down order, the production ones, MA-17. */
export function SupportAllocationInputsCard({ state, language, t }: Shown) {
  return (
    <section className="card support-inputs" aria-labelledby="support-inputs">
      <h3 id="support-inputs">{t("support.inputs")}</h3>
      <p className="support-note">{t("support.orderNote")}</p>
      <section className="support-departments" aria-labelledby="support-services">
        <h4 id="support-services">{t("support.services")}</h4>
        {state.form.services.map((row, index) => (
          <ServiceFields
            key={row.id}
            row={row}
            index={index}
            state={state}
            language={language}
            t={t}
          />
        ))}
      </section>
      <ProductionFields state={state} t={t} />
      <div className="ui-form-actions">
        <button
          type="button"
          className="btn btn-secondary"
          disabled={!state.canAddService}
          onClick={state.addService}
        >
          {t("support.addService")}
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={!state.canAddProduction}
          onClick={state.addProduction}
        >
          {t("support.addProduction")}
        </button>
        <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
          {t("support.sample")}
        </button>
      </div>
    </section>
  );
}
