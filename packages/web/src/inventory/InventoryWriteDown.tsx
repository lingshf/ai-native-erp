import type { InventoryWriteDownInputs } from "@erp/core/contracts/inventory-write-down";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
// Same import order as ProcessCosting and BadDebtAllowance: the preload lists match, which keeps
// the first screen within its FAMA-22 budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { ItemInputTable } from "./inventory-write-down-inputs.tsx";
import {
  type InventoryWriteDownText,
  inventoryWriteDownText,
} from "./inventory-write-down-labels.ts";
import { InventoryWriteDownResult } from "./inventory-write-down-result.tsx";
import { type InventoryWriteDownState, useInventoryWriteDown } from "./use-inventory-write-down.ts";
import "./inventory-write-down.css";

/**
 * FAMA-22 (D979): the year-end write-down of FA-9 to the lower of cost and net realizable value,
 * item by item, a teaching calculator. Calculated in the browser as the inputs are typed; nothing
 * is read from or written to the books.
 */
export default function InventoryWriteDown({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = inventoryWriteDownText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page write-down">
          <PageHeader
            title={t("writeDown.title")}
            description={t("writeDown.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("writeDown.noJournal")}</MessageBar>
          <p className="write-down-note">{t("writeDown.assumptions")}</p>
          <TeachingTip teaching={teaching} title={t("writeDown.teachingTitle")}>
            {t("writeDown.teaching")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} />
        </section>
      )}
    />
  );
}

const thisMonth = () => new Date().toLocaleDateString("sv-SE").slice(0, 7);
/** The request takes mutable arrays; the page's state is read-only. */
const sentInputs = (inputs: InventoryWriteDownInputs) => ({
  items: inputs.items.map((item) => ({ ...item })),
});

/** Why the ✦ cannot open, shown beside it and as its description; undefined once there is a result. */
function blockedReason(state: InventoryWriteDownState, t: InventoryWriteDownText) {
  return state.result ? undefined : `${t("writeDown.incomplete")} ${t("writeDown.explainBlocked")}`;
}

/**
 * The ✦ button beside the results' heading; while an input is broken it is blocked (D1110) and
 * says why. The blocked button has its own key, so an open panel closes when an input breaks.
 */
function ExplainButton({
  company,
  state,
  preferences,
  t,
}: {
  company: string;
  state: InventoryWriteDownState;
  preferences: Preferences;
  t: InventoryWriteDownText;
}) {
  const { language, teaching } = preferences;
  const blocked = blockedReason(state, t);
  return (
    <>
      <InterpretButton
        key={`${company} ${blocked ? "blocked" : JSON.stringify(state.inputs)}`}
        target={{
          company,
          month: thisMonth(),
          scope: { kind: "inventoryWriteDown", inputs: sentInputs(state.inputs) },
        }}
        teaching={teaching}
        language={language}
        label={t("writeDown.explain")}
        blocked={blocked}
      />
      {blocked && (
        <span id="write-down-blocked" className="write-down-note">
          {blocked}
        </span>
      )}
    </>
  );
}

/** D933 ② precedent: no Calculate button — the results follow the inputs. */
function Workspace({ company, preferences }: { company: string; preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = inventoryWriteDownText(language);
  const state = useInventoryWriteDown();
  return (
    <>
      <section className="card write-down-stack" aria-labelledby="write-down-inputs">
        <h3 id="write-down-inputs">{t("writeDown.inputs")}</h3>
        <ItemInputTable state={state} t={t} />
        <div className="ui-form-actions">
          <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
            {t("writeDown.sample")}
          </button>
        </div>
      </section>
      <section className="write-down-stack" aria-labelledby="write-down-results">
        <div className="write-down-head">
          <h3 id="write-down-results">{t("writeDown.results")}</h3>
          <ExplainButton company={company} state={state} preferences={preferences} t={t} />
        </div>
        {state.result && (
          <InventoryWriteDownResult
            result={state.result}
            language={language}
            teaching={teaching}
            t={t}
          />
        )}
      </section>
    </>
  );
}
