import { gradualSupplyTeaching } from "@erp/core/contracts/gradual-supply";
// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { CalculatorResults } from "../management/calculator-results.tsx";
import { businessKey, fieldCodes } from "./gradual-supply-form.ts";
import { GradualSupplyInputsCard } from "./gradual-supply-inputs.tsx";
import { type GradualSupplyText, gradualSupplyPageText } from "./gradual-supply-labels.ts";
import { GradualSupplyResult, GradualSupplyRules } from "./gradual-supply-result.tsx";
import { useGradualSupply } from "./use-gradual-supply.ts";
import "./gradual-supply.css";

/**
 * FAMA-95 (D1353): MA-44's gradual supply and make-or-buy — making's economic lot with gradual
 * supply against buying's with delivery all at once, each option's inventory and acquisition
 * cost, and which costs less in total. A teaching calculator: calculated in the browser as the
 * inputs are typed; nothing is read from or written to the books.
 */
export default function GradualSupply({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = gradualSupplyPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page gs">
          <PageHeader title={t("gs.title")} description={t("gs.description")} context={selector} />
          <MessageBar tone="info">{t("gs.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("gs.teachingTitle")}>
            {gradualSupplyTeaching(language).join(language === "zh" ? "" : " ")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} t={t} />
        </section>
      )}
    />
  );
}

type WorkspaceProps = {
  company: string;
  preferences: Preferences;
  t: GradualSupplyText;
};

/** No Calculate button: the result follows the inputs. */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language } = preferences;
  const state = useGradualSupply();
  return (
    <>
      <GradualSupplyInputsCard state={state} language={language} t={t} />
      <CalculatorResults
        prefix="gs"
        company={company}
        preferences={preferences}
        t={t}
        scope={{ kind: "gradualSupply", input: { ...state.form } }}
        state={state}
        businessKey={businessKey}
        fieldCodes={fieldCodes}
      >
        {state.rules && <GradualSupplyRules rules={state.rules} t={t} />}
        {state.result && <GradualSupplyResult result={state.result} language={language} t={t} />}
      </CalculatorResults>
    </>
  );
}
