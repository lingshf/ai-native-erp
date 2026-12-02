import type { ReactNode } from "react";
import type { JournalDraftDto } from "@erp/core/contracts/journals";
import { label, type LabelKey, type Language } from "./ui/index.ts";
import { MessageBar } from "./ui/components/index.tsx";
import { AiCandidate } from "./ai-panel/ai-candidate.tsx";
import { AiExplanation } from "./ai-panel/ai-explanation.tsx";
import { AiForm, AiSendActions } from "./ai-panel/ai-form.tsx";
import { AiDemoExamples, AiOffNote, DemoBadge } from "./ai-panel/ai-provider.tsx";
import { aiStatusLabels } from "./ai-panel/ai-status-labels.ts";
import { AiErrorBar, AiStatusBar } from "./ai-panel/ai-status-bars.tsx";
import type { T } from "./ai-panel/ai-text.ts";
import { useAiRequest } from "./ai-panel/use-ai-request.ts";
import { useAiStatus } from "./ai-panel/use-ai-status.ts";

export function AiPanel({
  company,
  month,
  language,
  teaching,
  disabled,
  adopt,
}: {
  company: string;
  month: string;
  language: Language;
  teaching: boolean;
  disabled: boolean;
  adopt: (draft: JournalDraftDto) => void;
}) {
  const t = (key: Exclude<LabelKey, "shell.httpError">) => label(language, key);
  const provider = useAiStatus();
  const badge = provider === "demo" && <DemoBadge language={language} />;
  return (
    <section className="card ai-panel" aria-label={t("ai.title")}>
      <header>
        <h3>{t("ai.title")}</h3>
        {badge}
      </header>
      <div className="body">
        {provider === "off" ? (
          <AiOffNote language={language} />
        ) : (
          <AiWorkspace
            {...{ company, month, language, teaching, disabled, adopt, t, badge }}
            demo={provider === "demo"}
          />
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
  demo,
}: Parameters<typeof AiPanel>[0] & { t: T; badge: ReactNode; demo: boolean }) {
  const ai = useAiRequest({ company, month, teaching, disabled });
  const demoText = demo ? aiStatusLabels[language] : undefined;
  const idle =
    !ai.pending &&
    !ai.cancelled &&
    ai.error === undefined &&
    !ai.candidate &&
    ai.explanation === null;
  return (
    <>
      <MessageBar tone="info">
        <strong>{t("ai.boundary")}</strong> {demoText?.disclosure ?? t("ai.disclosure")}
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
      {demo && (
        <AiDemoExamples language={language} disabled={ai.pending || disabled} fill={ai.setPrompt} />
      )}
      <AiSendActions
        t={t}
        pending={ai.pending}
        sendLabel={demoText?.send ?? t("ai.send")}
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
