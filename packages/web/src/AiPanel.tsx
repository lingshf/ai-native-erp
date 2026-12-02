import { type ReactNode, useEffect, useState } from "react";
import type { JournalDraftDto } from "@erp/core/contracts/journals";
import { label, type LabelKey, type Language } from "./ui/index.ts";
import { MessageBar } from "./ui/components/index.tsx";
import { AiCandidate } from "./ai-panel/ai-candidate.tsx";
import { AiExplanation } from "./ai-panel/ai-explanation.tsx";
import { AiForm, AiSendActions } from "./ai-panel/ai-form.tsx";
import { type AiStatusDto, aiDemoExamples, aiStatusSchema } from "@erp/core/contracts/ai-assistant";
import { masterRequest } from "./master-data-client.ts";
import { aiGuideUrl, aiStatusLabels } from "./ai-panel/ai-status-labels.ts";
import { AiErrorBar, AiStatusBar } from "./ai-panel/ai-status-bars.tsx";
import type { T } from "./ai-panel/ai-text.ts";
import { useAiRequest } from "./ai-panel/use-ai-request.ts";

type AiPanelProps = {
  company: string;
  month: string;
  language: Language;
  teaching: boolean;
  disabled: boolean;
  adopt: (draft: JournalDraftDto) => void;
};

export function AiPanel(props: AiPanelProps) {
  const { language } = props;
  const t = (key: Exclude<LabelKey, "shell.httpError">) => label(language, key);
  // D849: read the provider once per panel. Until it answers, or if it fails (an older server), it
  // is unknown and the panel behaves as before. A late setState after unmount is ignored by React.
  const [provider, setProvider] = useState<AiStatusDto["provider"]>();
  useEffect(() => {
    masterRequest("/api/v1/ai/status", aiStatusSchema).then(
      (status) => setProvider(status.provider),
      () => {},
    );
  }, []);
  const text = aiStatusLabels[language];
  // D849: neutral badge (no tone) on the panel and every result; it is present iff the provider is
  // the demo, so the workspace also keys the demo wording off it.
  const badge = provider === "demo" && <span className="badge">{text.demo}</span>;
  return (
    <section className="card ai-panel" aria-label={t("ai.title")}>
      <header>
        <h3>{t("ai.title")}</h3>
        {badge}
      </header>
      <div className="body">
        {provider === "off" ? (
          <AiStatusBar>
            <a href={aiGuideUrl}>{text.off}</a>
          </AiStatusBar>
        ) : (
          <AiWorkspace {...props} t={t} badge={badge} />
        )}
      </div>
    </section>
  );
}

function AiWorkspace({
  company,
  month,
  language,
  teaching,
  disabled,
  adopt,
  t,
  badge,
}: AiPanelProps & { t: T; badge: ReactNode }) {
  const ai = useAiRequest({ company, month, teaching, disabled });
  const idle =
    !ai.pending &&
    !ai.cancelled &&
    ai.error === undefined &&
    !ai.candidate &&
    ai.explanation === null;
  return (
    <>
      <MessageBar tone="info">
        <strong>{t("ai.boundary")}</strong>{" "}
        {badge ? aiDemoExamples[language].join(" · ") : t("ai.disclosure")}
      </MessageBar>
      <AiForm
        t={t}
        teaching={teaching}
        disabled={ai.pending || disabled}
        mode={ai.mode}
        prompt={ai.prompt}
        changeMode={ai.changeMode}
        changePrompt={ai.setPrompt}
      />
      {!ai.monthValid && <p className="jv-hint">{t("ai.month")}</p>}
      <AiSendActions
        t={t}
        pending={ai.pending}
        sendLabel={badge ? aiStatusLabels[language].send : t("ai.send")}
        sendDisabled={ai.pending || disabled || !ai.prompt.trim() || !ai.monthValid}
        send={ai.send}
        cancel={ai.cancel}
      />
      {ai.pending && <AiStatusBar>{t("ai.pending")}</AiStatusBar>}
      {ai.cancelled && <AiStatusBar>{t("ai.cancelled")}</AiStatusBar>}
      {ai.error !== undefined && <AiErrorBar t={t} error={ai.error} />}
      {idle && <p className="empty-state">{t("ai.empty")}</p>}
      {ai.candidate && (
        <AiCandidate
          t={t}
          language={language}
          teaching={teaching}
          disabled={disabled}
          candidate={ai.candidate}
          badge={badge}
          lineKeys={ai.lineKeys.current}
          adopt={adopt}
          dismiss={() => ai.setCandidate(null)}
        />
      )}
      {teaching && ai.explanation !== null && (
        <AiExplanation
          t={t}
          explanation={ai.explanation}
          badge={badge}
          dismiss={() => ai.setExplanation(null)}
        />
      )}
    </>
  );
}
