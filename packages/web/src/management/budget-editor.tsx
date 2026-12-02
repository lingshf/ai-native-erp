import { lazy, Suspense, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { BudgetActualDto, BudgetViewDto } from "@erp/core/contracts/management-accounting";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import { useInvoiceLeaveGuard } from "../trade-invoices/use-invoice-leave-guard.ts";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import type { BudgetText } from "./budget-labels.ts";
import {
  type BudgetGroup,
  budgetLines,
  changedCodes,
  isConflict,
  saveIssues,
  saveRows,
  savedDraft,
} from "./budget-model.ts";
import { BudgetTable } from "./budget-table.tsx";
import { type BudgetSave, reload, useBudgetCells } from "./use-budget.ts";

const BudgetAiDraft = lazy(() => import("./budget-ai-draft.tsx"));

type Props = {
  view: BudgetViewDto;
  actual: BudgetActualDto;
  group: BudgetGroup | undefined;
  save: BudgetSave;
  setDirty: (dirty: boolean) => void;
  preferences: Preferences;
  t: BudgetText;
};

/**
 * FAMA-08 (D861): the month's editable budget, keyed by its revision so a save or a reload starts
 * from what is stored. An AI candidate only fills cells; a 409 keeps the cells and offers a reload.
 */
export function BudgetEditor({ view, actual, group, save, setDirty, preferences, t }: Props) {
  const { language } = preferences;
  const { company, month } = view;
  const { draft, aiCodes, setCell, fill, restore } = useBudgetCells(view);
  const [aiOpen, setAiOpen] = useState(false);
  const client = useQueryClient();
  const dirty = changedCodes(savedDraft(view), draft).length > 0;
  useEffect(() => setDirty(dirty), [dirty, setDirty]);
  useInvoiceLeaveGuard({ busy: save.isPending, unsaved: dirty }, t("budget.leave"));
  const lines = budgetLines(view, actual).filter((line) => !group || line.reportGroup === group);
  const sent = saveRows(view, draft);
  return (
    <>
      <BudgetToolbar
        dirty={dirty}
        saving={save.isPending}
        save={() => save.mutate({ company, month, revision: view.revision, rows: sent })}
        aiOpen={aiOpen}
        setAiOpen={setAiOpen}
        interpret={view.revision > 0 && !dirty ? { company, month } : undefined}
        preferences={preferences}
        t={t}
      />
      {aiOpen && (
        <Suspense fallback={<p role="status">{t("master.loading")}</p>}>
          <BudgetAiDraft
            company={company}
            month={month}
            reportGroups={group ? [group] : undefined}
            language={language}
            fill={fill}
            close={() => setAiOpen(false)}
          />
        </Suspense>
      )}
      <BudgetNotices
        aiCount={aiCodes.size}
        saved={save.data?.revision === view.revision && !dirty}
        revision={view.revision}
        t={t}
      />
      <SaveOutcome
        error={save.error}
        sent={sent}
        reload={() => {
          save.reset();
          void reload(client, company, month).then(() =>
            restore(client.getQueryData<BudgetViewDto>(["budget", company, month])),
          );
        }}
        t={t}
      />
      <p className="budget-hint">{t("budget.savedBasis", { revision: view.revision })}</p>
      <BudgetTable
        lines={lines}
        draft={draft}
        setCell={setCell}
        aiCodes={aiCodes}
        totals={actual.totals}
        scale={actual.scale}
        disabled={save.isPending}
        language={language}
        t={t}
      />
    </>
  );
}

function BudgetNotices(props: {
  aiCount: number;
  saved: boolean;
  revision: number;
  t: BudgetText;
}) {
  const { aiCount, saved, revision, t } = props;
  return (
    <>
      {aiCount > 0 && (
        <MessageBar tone="info" role="status">
          <strong>✦ {t("budget.aiCandidate")}</strong> {t("budget.aiFilled", { count: aiCount })}
        </MessageBar>
      )}
      {saved && (
        <MessageBar tone="success" role="status">
          {t("budget.saved", { revision })}
        </MessageBar>
      )}
    </>
  );
}

function BudgetToolbar(props: {
  dirty: boolean;
  saving: boolean;
  save: () => void;
  aiOpen: boolean;
  setAiOpen: (open: boolean) => void;
  interpret: { company: string; month: string } | undefined;
  preferences: Preferences;
  t: BudgetText;
}) {
  const { dirty, saving, aiOpen, setAiOpen, interpret, t } = props;
  const { language, teaching } = props.preferences;
  return (
    <div className="budget-actions">
      <button
        type="button"
        className="btn btn-primary"
        disabled={!dirty || saving}
        onClick={props.save}
      >
        {saving ? t("budget.saving") : t("budget.save")}
      </button>
      <button
        type="button"
        className="btn btn-secondary ai-interpret-open"
        aria-expanded={aiOpen}
        onClick={() => setAiOpen(!aiOpen)}
      >
        ✦ {t("budget.aiDraft")}
      </button>
      {interpret ? (
        <InterpretButton
          target={{ ...interpret, scope: { kind: "budget" } }}
          teaching={teaching}
          language={language}
          label={t("budget.explain")}
        />
      ) : (
        dirty && <span className="budget-hint">{t("budget.explainAfterSave")}</span>
      )}
    </div>
  );
}

function SaveOutcome(props: {
  error: unknown;
  sent: readonly { account: string }[];
  reload: () => void;
  t: BudgetText;
}) {
  const { error, sent, reload, t } = props;
  if (!error) return null;
  if (isConflict(error))
    return (
      <MessageBar tone="warning" role="alert">
        {t("budget.conflict")}{" "}
        <button type="button" className="btn btn-secondary" onClick={reload}>
          {t("budget.reload")}
        </button>
      </MessageBar>
    );
  const issues = saveIssues(error, sent, t);
  return (
    <MessageBar tone="danger" role="alert">
      {issues.length > 0 ? t("budget.invalid") : t("master.error")}
      {issues.length > 0 && (
        <ul>
          {issues.map((issue) => (
            <li key={issue}>{issue}</li>
          ))}
        </ul>
      )}
    </MessageBar>
  );
}
