import type {
  BankReconciliationInputs,
  BankReconciliationItem,
} from "@erp/core/contracts/bank-reconciliation";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import { CompanyPage } from "../management/company-page.tsx";
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { BalanceFields, ItemTables } from "./bank-reconciliation-inputs.tsx";
import {
  type BankReconciliationText,
  bankReconciliationText,
} from "./bank-reconciliation-labels.ts";
import { BankReconciliationStatement } from "./bank-reconciliation-statement.tsx";
import { type BankReconciliationState, useBankReconciliation } from "./use-bank-reconciliation.ts";
import "./bank-reconciliation.css";

/**
 * FAMA-16 (D935): the bank reconciliation statement of FA-6, a teaching calculator. Calculated in
 * the browser as the inputs are typed; nothing is read from or written to the books.
 */
export function BankReconciliation({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = bankReconciliationText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page bank-reconciliation">
          <PageHeader
            title={t("bankReconciliation.title")}
            description={t("bankReconciliation.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("bankReconciliation.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("bankReconciliation.teachingTitle")}>
            {t("bankReconciliation.teaching")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} />
        </section>
      )}
    />
  );
}

const thisMonth = () => new Date().toLocaleDateString("sv-SE").slice(0, 7);
const copied = (items: readonly BankReconciliationItem[]) => items.map((item) => ({ ...item }));
/** The request takes mutable arrays; the page's state is read-only. */
const sentInputs = (inputs: BankReconciliationInputs) => ({
  bookBalance: inputs.bookBalance,
  bankBalance: inputs.bankBalance,
  bankCreditsNotBooked: copied(inputs.bankCreditsNotBooked),
  bankDebitsNotBooked: copied(inputs.bankDebitsNotBooked),
  depositsInTransit: copied(inputs.depositsInTransit),
  outstandingPayments: copied(inputs.outstandingPayments),
});

/** Why the ✦ cannot open, shown beside it and as its description; undefined once there is a result. */
function blockedReason(state: BankReconciliationState, t: BankReconciliationText) {
  return state.result
    ? undefined
    : `${t("bankReconciliation.incomplete")} ${t("bankReconciliation.explainBlocked")}`;
}

/**
 * The ✦ button beside the statement's heading; until there is a result it is blocked (D1110) and
 * says why. The blocked button has its own key, so an open panel closes when an input breaks.
 */
function ExplainButton({
  company,
  state,
  preferences,
  t,
}: {
  company: string;
  state: BankReconciliationState;
  preferences: Preferences;
  t: BankReconciliationText;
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
          scope: { kind: "bankReconciliation", inputs: sentInputs(state.inputs) },
        }}
        teaching={teaching}
        language={language}
        label={t("bankReconciliation.explain")}
        blocked={blocked}
      />
      {blocked && (
        <span id="bank-reconciliation-blocked" className="bank-reconciliation-note">
          {blocked}
        </span>
      )}
    </>
  );
}

/** D933 ② precedent: no Calculate button — the statement follows the inputs. */
function Workspace({ company, preferences }: { company: string; preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = bankReconciliationText(language);
  const state = useBankReconciliation();
  return (
    <>
      <section
        className="card bank-reconciliation-inputs"
        aria-labelledby="bank-reconciliation-inputs"
      >
        <h3 id="bank-reconciliation-inputs">{t("bankReconciliation.inputs")}</h3>
        <BalanceFields state={state} t={t} />
        <ItemTables state={state} t={t} />
        <div className="ui-form-actions">
          <button type="button" className="btn btn-secondary" onClick={state.loadSample}>
            {t("bankReconciliation.sample")}
          </button>
        </div>
      </section>
      <section
        className="bank-reconciliation-results"
        aria-labelledby="bank-reconciliation-results"
      >
        <div className="bank-reconciliation-head">
          <h3 id="bank-reconciliation-results">{t("bankReconciliation.results")}</h3>
          <ExplainButton company={company} state={state} preferences={preferences} t={t} />
        </div>
        {state.result && (
          <BankReconciliationStatement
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
