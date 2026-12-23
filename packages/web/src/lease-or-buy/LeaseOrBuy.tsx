// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { CalculatorResults } from "../management/calculator-results.tsx";
import { businessKey, fieldCodes } from "./lease-or-buy-form.ts";
import { LeaseOrBuyInputsCard } from "./lease-or-buy-inputs.tsx";
import { type LeaseOrBuyText, leaseOrBuyPageText } from "./lease-or-buy-labels.ts";
import { LeaseOrBuyResult, LeaseOrBuyRules } from "./lease-or-buy-result.tsx";
import { useLeaseOrBuy } from "./use-lease-or-buy.ts";
import "./lease-or-buy.css";

/**
 * FAMA-77 (D1311): MA-34's lease-or-buy decision. A teaching calculator: calculated in the
 * browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function LeaseOrBuy({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = leaseOrBuyPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page lb">
          <PageHeader title={t("lb.title")} description={t("lb.description")} context={selector} />
          <MessageBar tone="info">{t("lb.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("lb.teachingTitle")}>
            {t("lb.teachingSummary")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} t={t} />
        </section>
      )}
    />
  );
}

type WorkspaceProps = { company: string; preferences: Preferences; t: LeaseOrBuyText };

/** No Calculate button: the result follows the inputs. */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language } = preferences;
  const state = useLeaseOrBuy();
  return (
    <>
      <LeaseOrBuyInputsCard state={state} language={language} t={t} />
      <CalculatorResults
        prefix="lb"
        company={company}
        preferences={preferences}
        t={t}
        scope={{ kind: "leaseOrBuy", input: { ...state.form } }}
        state={state}
        businessKey={businessKey}
        fieldCodes={fieldCodes}
      >
        {state.rules && <LeaseOrBuyRules rules={state.rules} t={t} />}
        {state.result && (
          <LeaseOrBuyResult result={state.result} input={state.form} language={language} t={t} />
        )}
      </CalculatorResults>
    </>
  );
}
