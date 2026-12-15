import type { ShareBasedPaymentInput } from "@erp/core/contracts/share-based-payment";
import { useState } from "react";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { ShareBasedPaymentInputsCard } from "./share-based-payment-inputs.tsx";
import {
  type ShareBasedPaymentText,
  shareBasedPaymentPageText,
} from "./share-based-payment-labels.ts";
import { ShareBasedPaymentResult } from "./share-based-payment-result.tsx";
import {
  businessKey,
  type ShareBasedPaymentState,
  useShareBasedPayment,
} from "./use-share-based-payment.ts";
import "./share-based-payment.css";

/**
 * FAMA-58 (D1217): FA-29's equity-settled share options (CAS 11). A teaching calculator:
 * calculated in the browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function ShareBasedPayment({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = shareBasedPaymentPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page sbp">
          <PageHeader
            title={t("sbp.title")}
            description={t("sbp.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("sbp.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("sbp.teachingTitle")}>
            {t("sbp.teachingSummary")}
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
 * Why ✦ cannot open now, or undefined (FAMA-42's rule): field problems block only a closed ✦, so
 * an open one can still be collapsed (row i); a pending answer blocks it either way.
 */
function blockedReason(
  state: ShareBasedPaymentState,
  panel: PanelState,
  opened: boolean,
  t: ShareBasedPaymentText,
) {
  if (panel.pending) return t("sbp.pending");
  if (state.result || opened) return undefined;
  return t(state.issues.size > 0 ? "sbp.fixFields" : "sbp.incomplete");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "shareBasedPayment") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  return businessKey(panel.answered.company, scope.input as unknown as ShareBasedPaymentInput);
}

/** A value that belongs to one company: another company's reads as the initial one. */
function usePerCompany<T>(company: string, initial: T) {
  const [held, setHeld] = useState({ company, value: initial });
  const value = held.company === company ? held.value : initial;
  return [value, (next: T) => setHeld({ company, value: next })] as const;
}

type WorkspaceProps = { company: string; preferences: Preferences; t: ShareBasedPaymentText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside the
 * results' title: a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel. Esc and the panel's own collapse reach the page through `onPanel` only, so
 * `opened` follows its closing report (S59 rule 20, row i).
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useShareBasedPayment();
  const [panel, setPanel] = usePerCompany<PanelState>(company, closed);
  const [opened, setOpened] = usePerCompany(company, false);
  const answered = answeredKey(panel);
  const stale = answered !== undefined && answered !== businessKey(company, state.form);
  const blocked = blockedReason(state, panel, opened, t);
  const reportPanel = (next: PanelState) => {
    setPanel(next);
    if (!next.open) setOpened(false);
  };
  return (
    <>
      <ShareBasedPaymentInputsCard state={state} language={language} t={t} />
      <section className="sbp-results" aria-labelledby="sbp-results">
        <div className="sbp-head">
          <h3 id="sbp-results">{t("sbp.title")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "shareBasedPayment", input: { ...state.form } },
            }}
            teaching={teaching}
            language={language}
            label={t("sbp.explain")}
            ariaLabel={t("sbp.explain")}
            onPanel={reportPanel}
            onToggle={setOpened}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="sbp-note">{blocked}</p>}
        <p className="sbp-note">{t("sbp.privacy")}</p>
        <div role="status" className="sbp-stale">
          {stale ? t("sbp.stale") : ""}
        </div>
        {state.result && (
          <ShareBasedPaymentResult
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
