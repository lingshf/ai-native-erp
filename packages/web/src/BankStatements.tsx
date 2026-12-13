import { Link, Route, Routes, useParams, useSearchParams } from "react-router-dom";
import { CompanyPage } from "./management/company-page.tsx";
import { PageHeader, TeachingTip } from "./ui/components/index.tsx";
import type { Preferences } from "./ui/index.ts";
import type { Language } from "./ui/labels.ts";
import { AccountPanel } from "./bank-statement/account-panel.tsx";
import { type BankText, bankText } from "./bank-statement/bank-labels.ts";
import { listLink } from "./bank-statement/bank-shared.tsx";
import { ImportFormPage } from "./bank-statement/import-form.tsx";
import { StatementDetailPage } from "./bank-statement/statement-detail.tsx";
import { StatementList } from "./bank-statement/statement-list.tsx";

type Props = { company: string; t: BankText; language: Language };

/** §11: choose or register an account, then its statements. The account lives in the address. */
function AccountStatements(props: Props) {
  const [params, setParams] = useSearchParams();
  const bankAccount = params.get("bankAccount") ?? "";
  const choose = (chosen: string) =>
    setParams(
      (before) => {
        const next = new URLSearchParams(before);
        if (chosen) next.set("bankAccount", chosen);
        else next.delete("bankAccount");
        return next;
      },
      { replace: true },
    );
  return (
    <>
      <AccountPanel company={props.company} selected={bankAccount} t={props.t} onSelect={choose} />
      {bankAccount && <StatementList {...props} bankAccount={bankAccount} />}
    </>
  );
}

/** The list link that keeps the company and the account, above the form and the detail. */
function BackToList({ company, t }: { company: string; t: BankText }) {
  const [params] = useSearchParams();
  return (
    <Link to={listLink(company, params.get("bankAccount") ?? "")}>{t("bankStatement.back")}</Link>
  );
}

/** `/bank-statements/import` needs an account; without one it is the list. */
function ImportRoute(props: Props) {
  const [params] = useSearchParams();
  const bankAccount = params.get("bankAccount");
  if (!bankAccount) return <AccountStatements {...props} />;
  return (
    <ImportFormPage key={`${props.company} ${bankAccount}`} bankAccount={bankAccount} {...props} />
  );
}

/** FG26-C §11: a statement's teaching tips and ✦ follow the teaching preference. */
function StatementRoute(props: Props & { teaching: boolean }) {
  const { id = "" } = useParams();
  const [params] = useSearchParams();
  return <StatementDetailPage key={id} id={id} page={params.get("page") ?? ""} {...props} />;
}

/**
 * FG26-A (D1177, D1178): bank statements — registered bank accounts and the statements imported
 * for each (canonical CSV v1): the list, an import at `import` and a statement at `:id`.
 */
export default function BankStatements({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = bankText(language);
  return (
    <CompanyPage
      language={language}
      render={(selector, company) => {
        const props = { company, t, language };
        return (
          <section className="page bank-statements">
            <PageHeader
              title={t("bankStatement.title")}
              description={t("bankStatement.description")}
              context={selector}
            />
            <TeachingTip teaching={teaching} title={t("bankStatement.teachingTitle")}>
              {t("bankStatement.teaching")}
            </TeachingTip>
            <Routes>
              <Route index element={<AccountStatements {...props} />} />
              <Route
                path="import"
                element={
                  <>
                    <BackToList company={company} t={t} />
                    <ImportRoute {...props} />
                  </>
                }
              />
              <Route
                path=":id"
                element={
                  <>
                    <BackToList company={company} t={t} />
                    <StatementRoute {...props} teaching={teaching} />
                  </>
                }
              />
            </Routes>
          </section>
        );
      }}
    />
  );
}
