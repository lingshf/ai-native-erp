import type { AccountingPolicyChangeInput } from "@erp/core/contracts/accounting-policy-change";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { useResetOnCompanyChange } from "../ui/use-reset-on-company-change.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { businessKey, fieldCodes } from "./accounting-policy-change-form.ts";
import { AccountingPolicyChangeInputsCard } from "./accounting-policy-change-inputs.tsx";
import {
  type AccountingPolicyChangeText,
  accountingPolicyChangePageText,
} from "./accounting-policy-change-labels.ts";
import { AccountingPolicyChangeResult } from "./accounting-policy-change-result.tsx";
import {
  type AccountingPolicyChangeState,
  useAccountingPolicyChange,
} from "./use-accounting-policy-change.ts";
import "./accounting-policy-change.css";

/**
 * FAMA-69 (D1271): FA-36's change in accounting policy (CAS 28). A teaching calculator:
 * calculated in the browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function AccountingPolicyChange({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = accountingPolicyChangePageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page apc">
          <PageHeader
            title={t("apc.title")}
            description={t("apc.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("apc.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("apc.teachingTitle")}>
            {t("apc.teachingSummary")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} t={t} />
        </section>
      )}
    />
  );
}

const thisMonth = () => new Date().toLocaleDateString("sv-SE").slice(0, 7);
const closed: PanelState = { open: false, pending: false, answered: null, error: null };

/**
 * Why ✦ cannot open now, or undefined (FAMA-42's rule): field problems block ✦, and the button
 * closes an open panel (D1273 ②); a pending answer comes first, so a waiting panel stays open.
 * There is no whole-set rule, so no out-of-scope reason.
 */
function blockedReason(
  state: AccountingPolicyChangeState,
  panel: PanelState,
  t: AccountingPolicyChangeText,
) {
  if (panel.pending) return t("apc.pending");
  if (state.result) return undefined;
  return firstFieldReason(state, t);
}

/**
 * D1280 ②: name the first marked field in Tab order, else the first empty one. With no result the
 * core always reports a field, so `codes` is never empty here.
 */
function firstFieldReason(
  { codes, issues }: AccountingPolicyChangeState,
  t: AccountingPolicyChangeText,
) {
  const [marked] = issues.keys();
  if (marked) return t("apc.fixField", { field: t(`apc.${marked}`) });
  const [missing] = codes.keys();
  return t("apc.missingField", { field: t(`apc.${missing}`) });
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "accountingPolicyChange") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  const input = scope.input as unknown as AccountingPolicyChangeInput;
  return businessKey(panel.answered.company, input, fieldCodes(input));
}

type WorkspaceProps = { company: string; preferences: Preferences; t: AccountingPolicyChangeText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside the
 * results' title: a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel.
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useAccountingPolicyChange();
  const [panel, setPanel] = useResetOnCompanyChange<PanelState>(company, closed);
  const answered = answeredKey(panel);
  const stale =
    answered !== undefined && answered !== businessKey(company, state.form, state.codes);
  const blocked = blockedReason(state, panel, t);
  return (
    <>
      <AccountingPolicyChangeInputsCard state={state} language={language} t={t} />
      <section className="apc-results" aria-labelledby="apc-results">
        <div className="apc-head">
          <h3 id="apc-results">{t("apc.title")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "accountingPolicyChange", input: { ...state.form } },
            }}
            teaching={teaching}
            language={language}
            label={t("apc.explain")}
            ariaLabel={t("apc.explain")}
            onPanel={setPanel}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="apc-note">{blocked}</p>}
        <p className="apc-note">{t("apc.privacy")}</p>
        <div role="status" className="apc-stale">
          {stale ? t("apc.stale") : ""}
        </div>
        {state.result && (
          <AccountingPolicyChangeResult
            result={state.result}
            input={state.form}
            language={language}
            t={t}
          />
        )}
      </section>
    </>
  );
}
