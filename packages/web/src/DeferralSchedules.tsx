import { lazy, Suspense } from "react";
import { Link, Route, Routes, useParams, useSearchParams } from "react-router-dom";
import { CompanyPage } from "./management/company-page.tsx";
import { PageHeader, TeachingTip } from "./ui/components/index.tsx";
import type { Preferences } from "./ui/index.ts";
import { type DeferralText, deferralText } from "./deferral/deferral-labels.ts";
import { DeferralTabs } from "./deferral/accruals/deferral-tabs.tsx";
import { ScheduleDetailPage } from "./deferral/schedule-detail.tsx";
import { ScheduleFormPage } from "./deferral/schedule-form.tsx";
import { ScheduleList } from "./deferral/schedule-list.tsx";

type Props = { company: string; t: DeferralText; preferences: Preferences };

/** FG32-B: the accruals tab in its own chunk; schedule users pay no bytes for it. */
const AccrualsPage = lazy(() => import("./deferral/accruals/accruals-page.tsx"));

/** `/deferral-schedules/:id`; the detail refuses an id that is not a schedule id. */
function ScheduleRoute(props: Props) {
  const { id = "" } = useParams();
  return <ScheduleDetailPage key={id} id={id} {...props} />;
}

/** The list link that keeps the company, above the form and the detail. */
function BackToList({ t }: { t: DeferralText }) {
  const [params] = useSearchParams();
  return <Link to={`/deferral-schedules?${params}`}>{t("deferral.back")}</Link>;
}

/**
 * FG32-A (D1197): deferral schedules — a prepaid expense or deferred revenue spread over its
 * months, one DEFER journal a period (§1): the list, a new schedule at `new` and a schedule at `:id`.
 */
export default function DeferralSchedules({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = deferralText(language);
  return (
    <CompanyPage
      language={language}
      render={(selector, company) => {
        const props = { company, t, preferences };
        return (
          <section className="page deferral-schedules">
            <PageHeader
              title={t("deferral.title")}
              description={t("deferral.description")}
              context={selector}
            />
            <TeachingTip teaching={teaching} title={t("deferral.teachingTitle")}>
              {t("deferral.teaching")}
            </TeachingTip>
            <DeferralTabs company={company} language={language} />
            <Routes>
              <Route
                path="accruals/*"
                element={
                  <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
                    <AccrualsPage company={company} preferences={preferences} />
                  </Suspense>
                }
              />
              <Route index element={<ScheduleList {...props} language={language} />} />
              <Route
                path="new"
                element={
                  <>
                    <BackToList t={t} />
                    <ScheduleFormPage key={company} {...props} />
                  </>
                }
              />
              <Route
                path=":id"
                element={
                  <>
                    <BackToList t={t} />
                    <ScheduleRoute {...props} />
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
