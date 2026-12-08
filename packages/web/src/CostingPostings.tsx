import { Link, Route, Routes, useParams, useSearchParams } from "react-router-dom";
import { costingRunIdSchema } from "@erp/core/contracts/costing-posting-schema";
import { CompanyPage } from "./management/company-page.tsx";
import { PageHeader, TeachingTip } from "./ui/components/index.tsx";
import type { Preferences } from "./ui/index.ts";
import { type CostingText, costingText } from "./costing-posting/costing-labels.ts";
import { PostingFormPage } from "./costing-posting/posting-form.tsx";
import { RunDetailPage } from "./costing-posting/run-detail.tsx";
import { RunList } from "./costing-posting/run-list.tsx";

type Props = { company: string; t: CostingText; preferences: Preferences };

/** `/costing-postings/:runId`; anything that is not a run id goes back to the list. */
function RunRoute(props: Props) {
  const { runId = "" } = useParams();
  if (!costingRunIdSchema.safeParse(runId).success) return <RunList {...props} />;
  return <RunDetailPage key={runId} runId={runId} {...props} />;
}

/** The list link that keeps the company, above the form and the detail. */
function BackToList({ t }: { t: CostingText }) {
  const [params] = useSearchParams();
  return <Link to={`/costing-postings?${params}`}>{t("costing.back")}</Link>;
}

/**
 * GL-COST-01 (D1049): cost postings — a job order costing run posted to the general ledger as
 * one journal (§1): the list, a new posting at `new` and a run's detail at `:runId`.
 */
export default function CostingPostings({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = costingText(language);
  return (
    <CompanyPage
      language={language}
      render={(selector, company) => {
        const props = { company, t, preferences };
        return (
          <section className="page costing-postings">
            <PageHeader
              title={t("costing.title")}
              description={t("costing.description")}
              context={selector}
            />
            <TeachingTip teaching={teaching} title={t("costing.teachingTitle")}>
              {t("costing.teaching")}
            </TeachingTip>
            <Routes>
              <Route index element={<RunList {...props} />} />
              <Route
                path="new"
                element={
                  <>
                    <BackToList t={t} />
                    <PostingFormPage key={company} {...props} />
                  </>
                }
              />
              <Route
                path=":runId"
                element={
                  <>
                    <BackToList t={t} />
                    <RunRoute {...props} />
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
