// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { CalculatorResults } from "../management/calculator-results.tsx";
import { businessKey, fieldCodes } from "./sale-leaseback-form.ts";
import { SaleLeasebackInputsCard } from "./sale-leaseback-inputs.tsx";
import { type SaleLeasebackText, saleLeasebackPageText } from "./sale-leaseback-labels.ts";
import { SaleLeasebackResult, SaleLeasebackRules } from "./sale-leaseback-result.tsx";
import { useSaleLeaseback } from "./use-sale-leaseback.ts";
import "./sale-leaseback.css";

/**
 * FAMA-88 (D1336): FA-43's sale and leaseback for the seller-lessee. A teaching calculator:
 * calculated in the browser as the inputs are typed; nothing is read from or written to the books.
 */
export default function SaleLeaseback({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = saleLeasebackPageText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page slb">
          <PageHeader
            title={t("slb.title")}
            description={t("slb.description")}
            context={selector}
          />
          <MessageBar tone="info">{t("slb.noJournal")}</MessageBar>
          <TeachingTip teaching={teaching} title={t("slb.teachingTitle")}>
            {t("slb.teachingSummary")}
          </TeachingTip>
          <Workspace company={company} preferences={preferences} t={t} />
        </section>
      )}
    />
  );
}

type WorkspaceProps = { company: string; preferences: Preferences; t: SaleLeasebackText };

/** No Calculate button: the result follows the inputs. */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language } = preferences;
  const state = useSaleLeaseback();
  return (
    <>
      <SaleLeasebackInputsCard state={state} language={language} t={t} />
      <CalculatorResults
        prefix="slb"
        company={company}
        preferences={preferences}
        t={t}
        scope={{ kind: "saleLeaseback", input: { ...state.form } }}
        state={state}
        businessKey={businessKey}
        fieldCodes={fieldCodes}
      >
        {state.rules && <SaleLeasebackRules rules={state.rules} t={t} />}
        {state.result && (
          <SaleLeasebackResult result={state.result} input={state.form} language={language} t={t} />
        )}
      </CalculatorResults>
    </>
  );
}
