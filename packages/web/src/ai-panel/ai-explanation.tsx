import type { ReactNode } from "react";
import type { T } from "./ai-text.ts";

export function AiExplanation({
  t,
  explanation,
  badge,
  dismiss,
}: {
  t: T;
  explanation: string;
  badge: ReactNode;
  dismiss: () => void;
}) {
  return (
    <article className="ai-result">
      <header>
        <h4>{t("ai.explain")}</h4>
        {badge}
      </header>
      <div className="explanation">{explanation}</div>
      <div className="ui-form-actions">
        <button type="button" className="btn btn-subtle" onClick={dismiss}>
          {t("ai.discard")}
        </button>
      </div>
    </article>
  );
}
