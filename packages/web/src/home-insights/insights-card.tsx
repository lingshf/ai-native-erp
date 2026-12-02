import { Link } from "react-router-dom";
import type { InsightDto } from "@erp/core/contracts/insights";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import { useActiveCompany } from "../companies/use-active-company.ts";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { insightsText } from "./insights-labels.ts";
import { useInsights } from "./use-insights.ts";
import "./insights.css";

/**
 * AI-05 (D839): the home page's "needs attention" card for the active company. Each item links to
 * the page that resolves it and can be explained by AI from its category and figures alone.
 */
export default function InsightsCard({ preferences }: { preferences: Preferences }) {
  const { company } = useActiveCompany();
  if (!company) return null;
  return <InsightsList key={company} company={company} preferences={preferences} />;
}

function InsightsList({ company, preferences }: { company: string; preferences: Preferences }) {
  const t = insightsText(preferences.language);
  const insights = useInsights(company);
  const { data } = insights;
  return (
    <section className="card insights-card" aria-labelledby="insights-heading">
      <header>
        <h3 id="insights-heading">
          {t.heading}
          {data?.month && <span className="insights-month">{data.month}</span>}
        </h3>
      </header>
      <div className="body">
        {insights.isPending && <p role="status">{t.loading}</p>}
        {insights.isError && (
          <MessageBar tone="danger" role="alert">
            {t.error}{" "}
            <button type="button" className="btn btn-secondary" onClick={() => insights.refetch()}>
              {t.retry}
            </button>
          </MessageBar>
        )}
        {data && data.items.length === 0 && <p className="insights-empty">{t.empty}</p>}
        {data?.month && data.items.length > 0 && (
          <ul className="insights-list">
            {data.items.map((item) => (
              <InsightRow
                key={item.id}
                item={item}
                company={company}
                month={data.month ?? ""}
                preferences={preferences}
              />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function InsightRow({
  item,
  company,
  month,
  preferences,
}: {
  item: InsightDto;
  company: string;
  month: string;
  preferences: Preferences;
}) {
  const { language, teaching } = preferences;
  const t = insightsText(language);
  const scope = {
    kind: "insight" as const,
    category: item.category,
    ...(item.currency && { currency: item.currency }),
  };
  return (
    <li className="insights-item">
      <div className="insights-line">
        <span className="insights-text">
          <Link to={item.href}>{t.categories[item.category]}</Link>
          <span className="insights-figures">
            {t.count(item.count)}
            {item.amount && ` · ${item.amount} ${item.currency}`}
          </span>
        </span>
        <InterpretButton
          key={item.id}
          target={{ company, month, scope }}
          teaching={teaching}
          language={language}
          label={t.ask}
        />
      </div>
      {item.top && (
        <ul className="insights-top">
          {item.top.map((row) => (
            <li key={row.documentId}>
              <Link to={row.href}>{row.number}</Link> · {row.party} · {t.due(row.dueDate)} ·{" "}
              {row.amount}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
