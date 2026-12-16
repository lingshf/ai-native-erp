import type { HeldForSaleInput } from "@erp/core/contracts/held-for-sale";
import { useState } from "react";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { PanelState } from "../ai-interpret/use-interpret.ts";
// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { businessKey } from "./held-for-sale-form.ts";
import { HeldForSaleInputsCard } from "./held-for-sale-inputs.tsx";
import { type HeldForSaleText, heldForSalePageText } from "./held-for-sale-labels.ts";
import { HeldForSaleResult, HeldForSaleRules } from "./held-for-sale-result.tsx";
import { type HeldForSaleState, useHeldForSale } from "./use-held-for-sale.ts";
import "./held-for-sale.css";

/**
 * FAMA-64 (D1256): FA-33's non-current asset held for sale (CAS 42). A teaching calculator:
 * calculated in the browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function HeldForSale({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = heldForSalePageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page hfs">
          <PageHeader
            title={t("hfs.title")}
            description={t("hfs.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("hfs.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("hfs.teachingTitle")}>
            {t("hfs.teachingSummary")}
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
 * Why ✦ cannot open now, or undefined (FAMA-42's rule): field problems and broken whole-set rules
 * block only a closed ✦, so an open one can still be collapsed (row i); a pending answer blocks
 * it either way.
 */
function blockedReason(
  state: HeldForSaleState,
  panel: PanelState,
  opened: boolean,
  t: HeldForSaleText,
) {
  if (panel.pending) return t("hfs.pending");
  if (state.result || opened) return undefined;
  if (state.rules) return t("hfs.outOfScope");
  return t(state.issues.size > 0 ? "hfs.fixFields" : "hfs.incomplete");
}

/** The answered input's business key; the panel reports the target it sent (D1106). */
function answeredKey(panel: PanelState) {
  const scope = panel.answered?.scope;
  if (!panel.answered || scope?.kind !== "heldForSale") return undefined;
  // The panel captured this page's own target, so the input has the core's wire shape.
  return businessKey(panel.answered.company, scope.input as unknown as HeldForSaleInput);
}

/**
 * A value that starts over at `initial` on every company change, so going A → B → A never brings
 * back A's earlier value: the ✦ keyed by the company is new by then and has no panel.
 */
function useResetOnCompanyChange<T>(company: string, initial: T) {
  const [held, setHeld] = useState({ company, value: initial });
  if (held.company !== company) setHeld({ company, value: initial });
  const value = held.company === company ? held.value : initial;
  return [value, (next: T) => setHeld({ company, value: next })] as const;
}

type WorkspaceProps = { company: string; preferences: Preferences; t: HeldForSaleText };

/**
 * No Calculate button — the result follows the inputs. One ✦ keyed by the company beside the
 * results' title: a changed input keeps the panel and marks its answer stale; another company
 * starts with no panel. Esc and the panel's own collapse reach the page through `onPanel` only, so
 * `opened` follows its closing report (S59 rule 20, row i).
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useHeldForSale();
  const [panel, setPanel] = useResetOnCompanyChange<PanelState>(company, closed);
  const [opened, setOpened] = useResetOnCompanyChange(company, false);
  const answered = answeredKey(panel);
  const stale = answered !== undefined && answered !== businessKey(company, state.form);
  const blocked = blockedReason(state, panel, opened, t);
  const reportPanel = (next: PanelState) => {
    setPanel(next);
    if (!next.open) setOpened(false);
  };
  return (
    <>
      <HeldForSaleInputsCard state={state} language={language} t={t} />
      <section className="hfs-results" aria-labelledby="hfs-results">
        <div className="hfs-head">
          <h3 id="hfs-results">{t("hfs.title")}</h3>
          <InterpretButton
            key={company}
            target={{
              company,
              month: thisMonth(),
              scope: { kind: "heldForSale", input: { ...state.form } },
            }}
            teaching={teaching}
            language={language}
            label={t("hfs.explain")}
            ariaLabel={t("hfs.explain")}
            onPanel={reportPanel}
            onToggle={setOpened}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="hfs-note">{blocked}</p>}
        <p className="hfs-note">{t("hfs.privacy")}</p>
        <div role="status" className="hfs-stale">
          {stale ? t("hfs.stale") : ""}
        </div>
        {state.rules && <HeldForSaleRules rules={state.rules} t={t} />}
        {state.result && <HeldForSaleResult result={state.result} language={language} t={t} />}
      </section>
    </>
  );
}
