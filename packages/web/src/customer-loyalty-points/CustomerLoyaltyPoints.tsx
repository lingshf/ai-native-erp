// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { CalculatorResults } from "../management/calculator-results.tsx";
import { businessKey, fieldCodes } from "./customer-loyalty-points-form.ts";
import { CustomerLoyaltyPointsInputsCard } from "./customer-loyalty-points-inputs.tsx";
import {
  type CustomerLoyaltyPointsText,
  customerLoyaltyPointsPageText,
} from "./customer-loyalty-points-labels.ts";
import {
  CustomerLoyaltyPointsResult,
  CustomerLoyaltyPointsRules,
} from "./customer-loyalty-points-result.tsx";
import { useCustomerLoyaltyPoints } from "./use-customer-loyalty-points.ts";
import "./customer-loyalty-points.css";

/**
 * FAMA-92 (D1347): FA-45's allocation of the transaction price to loyalty points. A teaching
 * calculator: calculated in the browser as the inputs are typed; nothing is read from or written
 * to the books.
 */
export default function CustomerLoyaltyPoints({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = customerLoyaltyPointsPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page clp">
          <PageHeader
            title={t("clp.title")}
            description={t("clp.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("clp.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("clp.teachingTitle")}>
            {t("clp.teachingSummary")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} t={t} />
        </section>
      )}
    />
  );
}

type WorkspaceProps = { company: string; preferences: Preferences; t: CustomerLoyaltyPointsText };

/** No Calculate button: the result follows the inputs. */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language } = preferences;
  const state = useCustomerLoyaltyPoints();
  return (
    <>
      <CustomerLoyaltyPointsInputsCard state={state} language={language} t={t} />
      <CalculatorResults
        prefix="clp"
        company={company}
        preferences={preferences}
        t={t}
        scope={{ kind: "customerLoyaltyPoints", input: { ...state.form } }}
        state={state}
        businessKey={businessKey}
        fieldCodes={fieldCodes}
      >
        {state.rules && <CustomerLoyaltyPointsRules rules={state.rules} t={t} />}
        {state.result && (
          <CustomerLoyaltyPointsResult
            result={state.result}
            input={state.form}
            language={language}
            t={t}
          />
        )}
      </CalculatorResults>
    </>
  );
}
