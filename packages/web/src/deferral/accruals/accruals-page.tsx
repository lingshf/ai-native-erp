import { Link, Route, Routes, useParams } from "react-router-dom";
import type { Preferences } from "../../ui/index.ts";
import { accrualsLink } from "./accrual-api.ts";
import { AccrualDetailPage } from "./accrual-detail.tsx";
import { AccrualFormPage } from "./accrual-form.tsx";
import { type AccrualText, accrualText } from "./accrual-labels.ts";
import { AccrualList } from "./accrual-list.tsx";

type Props = { company: string; t: AccrualText; preferences: Preferences };

/** `accruals/:id`; the detail refuses an id that is not an accrual id. */
function AccrualRoute(props: Props) {
  const { id = "" } = useParams();
  return <AccrualDetailPage key={id} id={id} {...props} />;
}

function BackToList({ company, t }: { company: string; t: AccrualText }) {
  return <Link to={accrualsLink(company)}>{t("accrual.back")}</Link>;
}

/**
 * FG32-B (D1208, D1209): the "Accruals" tab of `/deferral-schedules`, loaded on its own — the
 * list, a new accrual at `new` and an accrual at `:id`.
 */
export default function AccrualsPage({
  company,
  preferences,
}: {
  company: string;
  preferences: Preferences;
}) {
  const t = accrualText(preferences.language);
  const props = { company, t, preferences };
  return (
    <Routes>
      <Route index element={<AccrualList {...props} language={preferences.language} />} />
      <Route
        path="new"
        element={
          <>
            <BackToList company={company} t={t} />
            <AccrualFormPage key={company} {...props} />
          </>
        }
      />
      <Route
        path=":id"
        element={
          <>
            <BackToList company={company} t={t} />
            <AccrualRoute {...props} />
          </>
        }
      />
    </Routes>
  );
}
