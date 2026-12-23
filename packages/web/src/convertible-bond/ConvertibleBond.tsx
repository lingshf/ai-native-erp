import type { ConvertibleBondFinancingInput } from "@erp/core/contracts/convertible-bond";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { useResetOnCompanyChange } from "../ui/use-reset-on-company-change.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { firstFieldReason } from "../management/calculator-page.ts";
import { businessKey, fieldCodes } from "./convertible-bond-form.ts";
import { ConvertibleBondInputsCard } from "./convertible-bond-inputs.tsx";
import { type ConvertibleBondText, convertibleBondPageText } from "./convertible-bond-labels.ts";
import { ConvertibleBondResult, ConvertibleBondRules } from "./convertible-bond-result.tsx";
import { type ConvertibleBondState, useConvertibleBond } from "./use-convertible-bond.ts";
import "./convertible-bond.css";

/**
 * FAMA-85 (D1327): MA-39's convertible bond financing from the investor's side. A teaching
 * calculator: calculated in the browser as the inputs are typed; nothing is read from or written
 * to the books.
 */
export default function ConvertibleBond({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = convertibleBondPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page cvb">
          <PageHeader
            title={t("cvb.title")}
            description={t("cvb.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("cvb.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("cvb.teachingTitle")}>
            {t("cvb.teachingSummary")}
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
 * A broken whole-set rule is out of scope; then the first field problem.
 */
function blockedReason(state: ConvertibleBondState, panel: PanelState, t: ConvertibleBondText) {
  if (panel.pending) return t("cvb.pending");
  if (state.result) return undefined;
  if (state.rules) return t("cvb.outOfScope");
  return firstFieldReason(state, t, "cvb");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "convertibleBond") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  const input = scope.input as unknown as ConvertibleBondFinancingInput;
  return businessKey(panel.answered.company, input, fieldCodes(input));
}

type WorkspaceProps = { company: string; preferences: Preferences; t: ConvertibleBondText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside the
 * results' title: a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel.
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useConvertibleBond();
  const [panel, setPanel] = useResetOnCompanyChange<PanelState>(company, closed);
  const answered = answeredKey(panel);
  const stale =
    answered !== undefined && answered !== businessKey(company, state.form, state.codes);
  const blocked = blockedReason(state, panel, t);
  return (
    <>
      <ConvertibleBondInputsCard state={state} language={language} t={t} />
      <section className="cvb-results" aria-labelledby="cvb-results">
        <div className="cvb-head">
          <h3 id="cvb-results">{t("cvb.results")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "convertibleBond", input: { ...state.form } },
            }}
            teaching={teaching}
            language={language}
            label={t("cvb.explain")}
            ariaLabel={t("cvb.explain")}
            onPanel={setPanel}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="cvb-note">{blocked}</p>}
        <p className="cvb-note">{t("cvb.privacy")}</p>
        <div role="status" className="cvb-stale">
          {stale ? t("cvb.stale") : ""}
        </div>
        {state.rules && <ConvertibleBondRules rules={state.rules} t={t} />}
        {state.result && (
          <ConvertibleBondResult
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
