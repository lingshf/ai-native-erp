import { aiDemoExamples } from "@erp/core/contracts/ai-assistant";
import type { Language } from "../ui/index.ts";
import { MessageBar } from "../ui/components/index.tsx";
import { aiGuideUrl, aiStatusLabels } from "./ai-status-labels.ts";

/** Neutral badge (no tone): marks the panel and every result as scripted demo output (D849). */
export function DemoBadge({ language }: { language: Language }) {
  return <span className="badge">{aiStatusLabels[language].demo}</span>;
}

export function AiOffNote({ language }: { language: Language }) {
  const text = aiStatusLabels[language];
  return (
    <MessageBar tone="info" role="status">
      {text.off}{" "}
      <a href={aiGuideUrl} target="_blank" rel="noreferrer">
        {text.guide}
      </a>
    </MessageBar>
  );
}

export function AiDemoExamples({
  language,
  disabled,
  fill,
}: {
  language: Language;
  disabled: boolean;
  fill: (prompt: string) => void;
}) {
  return (
    <p className="jv-hint">
      {aiStatusLabels[language].examples}{" "}
      {aiDemoExamples[language].map((example) => (
        <button
          key={example}
          type="button"
          className="btn btn-subtle"
          disabled={disabled}
          onClick={() => fill(example)}
        >
          {example}
        </button>
      ))}
    </p>
  );
}
