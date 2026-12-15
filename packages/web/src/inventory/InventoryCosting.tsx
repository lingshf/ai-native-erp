import type { InventoryCostingInputs } from "@erp/core/contracts/inventory-costing";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
// Same import order as BadDebtAllowance: the two preload lists match, which keeps the first screen
// within its FAMA-20 budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { MovementTable, OpeningInput } from "./inventory-costing-inputs.tsx";
import { type InventoryCostingText, inventoryCostingText } from "./inventory-costing-labels.ts";
import { InventoryCostingResult } from "./inventory-costing-result.tsx";
import { type InventoryCostingState, useInventoryCosting } from "./use-inventory-costing.ts";
import "./inventory-costing.css";

/**
 * FAMA-20 (D958): FA-8's cost of inventory issued by first in first out, the monthly weighted
 * average and the moving average, side by side — a teaching calculator. Calculated in the browser
 * as the inputs are typed; nothing is read from or written to the books or the inventory ledger.
 */
export default function InventoryCosting({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = inventoryCostingText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page inventory-costing">
          <PageHeader
            title={t("costing.title")}
            description={t("costing.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("costing.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("costing.teachingTitle")}>
            {t("costing.teaching")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} />
        </section>
      )}
    />
  );
}

const thisMonth = () => new Date().toLocaleDateString("sv-SE").slice(0, 7);
/** The request takes mutable arrays; the page's state is read-only. */
const sentInputs = (inputs: InventoryCostingInputs) => ({
  ...inputs,
  movements: inputs.movements.map((movement) => ({ ...movement })),
});

/** Why the ✦ cannot open, shown beside it and as its description; undefined once there is a result. */
function blockedReason(state: InventoryCostingState, t: InventoryCostingText) {
  return state.result ? undefined : `${t("costing.incomplete")} ${t("costing.explainBlocked")}`;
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
  state: InventoryCostingState;
  preferences: Preferences;
  t: InventoryCostingText;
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
          scope: { kind: "inventoryCosting", inputs: sentInputs(state.inputs) },
        }}
        teaching={teaching}
        language={language}
        label={t("costing.explain")}
        blocked={blocked}
      />
      {blocked && (
        <span id="inventory-costing-blocked" className="inventory-costing-note">
          {blocked}
        </span>
      )}
    </>
  );
}

/** D933 ② precedent: no Calculate button — the results follow the inputs. */
function Workspace({ company, preferences }: { company: string; preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = inventoryCostingText(language);
  const state = useInventoryCosting();
  return (
    <>
      <section className="card inventory-costing-inputs" aria-labelledby="inventory-costing-inputs">
        <h3 id="inventory-costing-inputs">{t("costing.inputs")}</h3>
        <fieldset className="inventory-costing-opening">
          <legend>{t("costing.opening")}</legend>
          <OpeningInput field="openingQuantity" state={state} t={t} />
          <OpeningInput field="openingUnitCost" state={state} t={t} />
        </fieldset>
        <MovementTable state={state} t={t} />
        <OpeningInput field="salesRevenue" state={state} t={t} />
        <div className="ui-form-actions">
          <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
            {t("costing.sample")}
          </button>
        </div>
      </section>
      <section className="inventory-costing-results" aria-labelledby="inventory-costing-results">
        <div className="inventory-costing-head">
          <h3 id="inventory-costing-results">{t("costing.results")}</h3>
          <ExplainButton company={company} state={state} preferences={preferences} t={t} />
        </div>
        {state.result && (
          <InventoryCostingResult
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
