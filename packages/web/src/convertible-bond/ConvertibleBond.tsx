// Same import order as High-low: the preload lists match, which keeps the first screen within
// its budget.
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { CalculatorResults } from "../management/calculator-results.tsx";
import { businessKey, fieldCodes } from "./convertible-bond-form.ts";
import { ConvertibleBondInputsCard } from "./convertible-bond-inputs.tsx";
import { type ConvertibleBondText, convertibleBondPageText } from "./convertible-bond-labels.ts";
import { ConvertibleBondResult, ConvertibleBondRules } from "./convertible-bond-result.tsx";
import { useConvertibleBond } from "./use-convertible-bond.ts";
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

type WorkspaceProps = { company: string; preferences: Preferences; t: ConvertibleBondText };

/** No Calculate button: the result follows the inputs. */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language } = preferences;
  const state = useConvertibleBond();
  return (
    <>
      <ConvertibleBondInputsCard state={state} language={language} t={t} />
      <CalculatorResults
        prefix="cvb"
        company={company}
        preferences={preferences}
        t={t}
        scope={{ kind: "convertibleBond", input: { ...state.form } }}
        state={state}
        businessKey={businessKey}
        fieldCodes={fieldCodes}
      >
        {state.rules && <ConvertibleBondRules rules={state.rules} t={t} />}
        {state.result && (
          <ConvertibleBondResult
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
