import { useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { companiesPageSchema, type CompanyDto } from "@erp/core/contracts/master-data";
import { masterRequest } from "./master-data-client.ts";
import { CurrencyScaleFailure } from "./fx/currency-scale-failure.tsx";
import { useCurrencyReads, useTradeMoney } from "./trade-money.ts";
import { label, type Preferences } from "./ui/index.ts";
import { adjustmentTeaching } from "./ui/trade-adjustment-teaching.ts";
import { returnLabels } from "./ui/inventory-return-labels.ts";
import { partyFilterLabels } from "./ui/trade-adjustment-filter-labels.ts";
import { useInvoiceLeaveGuard } from "./trade-invoices/use-invoice-leave-guard.ts";
import { MessageBar, PageHeader, TeachingTip } from "./ui/components/index.tsx";
import { advanceFx, type Draft, type T } from "./trade-adjustments/action-draft.ts";
import {
  useActionDraft,
  useActionItems,
  usePreviewLines,
  type Guard,
} from "./trade-adjustments/use-action-entry.ts";
import {
  applyPartyFilter,
  changeDraft,
  clearEntry,
  runAction,
} from "./trade-adjustments/action-commands.ts";
import { ActionCommandBar } from "./trade-adjustments/action-command-bar.tsx";
import { ActionErrors, ReceiptBar, UncertainBar } from "./trade-adjustments/action-messages.tsx";
import { ActionGeneralTab } from "./trade-adjustments/action-general-tab.tsx";
import { ActionAllocationTab } from "./trade-adjustments/action-allocation-tab.tsx";
import { ActionResultTab } from "./trade-adjustments/action-result-tab.tsx";
import "./pages/trade-settlements.css";
import { CompanySwitcher, activeCompany } from "./companies/company-switcher.tsx";
export function TradeAdjustments({ preferences }: { preferences: Preferences }) {
  const t = (key: Exclude<Parameters<typeof label>[1], "shell.httpError">) =>
    label(preferences.language, key);
  const r = returnLabels[preferences.language];
  // FAMA-02c (D842): the company lives in the address, so the app bar and links follow it.
  const [params, setParams] = useSearchParams();
  const setSelected = (code: string) => setParams({ company: code });
  const [guard, setGuard] = useState({ busy: false, unsaved: false });
  useInvoiceLeaveGuard(guard, t("trade.leaveConfirm"));
  const companies = useInfiniteQuery({
    queryKey: ["companies"],
    initialPageParam: "",
    queryFn: ({ pageParam, signal }) =>
      masterRequest(
        `/api/v1/companies?limit=100${pageParam ? `&cursor=${encodeURIComponent(pageParam)}` : ""}`,
        companiesPageSchema,
        { signal },
      ),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
  const rows = companies.data?.pages.flatMap((page) => page.items) ?? [];
  const company = activeCompany(rows, params.get("company"));
  return (
    <section className="page trade-adjustments">
      <PageHeader
        title={t("tadj.title")}
        description={t("tadj.description")}
        context={
          <>
            <CompanySwitcher
              id="tadj-company"
              label={t("master.company")}
              language={preferences.language}
              companies={rows}
              value={company?.code ?? ""}
              disabled={guard.busy || guard.unsaved}
              onChange={(code) => setSelected(code)}
            />
            {companies.hasNextPage && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => void companies.fetchNextPage()}
              >
                {t("master.loadMore")}
              </button>
            )}
          </>
        }
      />
      <MessageBar tone="info">{r.boundary}</MessageBar>
      {companies.isError && (
        <MessageBar tone="danger" role="alert">
          {t("master.error")}
        </MessageBar>
      )}
      {company && (
        <ActionEntry
          key={company.code}
          company={company}
          preferences={preferences}
          onGuard={setGuard}
        />
      )}
    </section>
  );
}

function ActionEntry({
  company,
  preferences,
  onGuard,
}: {
  company: CompanyDto;
  preferences: Preferences;
  onGuard: (guard: Guard) => void;
}) {
  const t: T = (key) => label(preferences.language, key);
  const r = returnLabels[preferences.language];
  const tradeMoney = useTradeMoney(company, preferences.language);
  const { money } = tradeMoney;
  const entry = {
    ...useActionDraft(company, onGuard),
    ...useActionItems(company),
    company,
    t,
    r,
  };
  const previewLines = usePreviewLines(entry.preview);
  const { saved, draft, locked, busy, uncertain, storageFailed, preview, receipt, page } = entry;
  const run = (confirm: boolean) => void runAction(entry, confirm);
  const change = (patch: Partial<Draft>) => changeDraft(entry, patch);
  const view = { t, r, money, draft, rows: entry.rows, change };
  const result = receipt ?? preview;
  const target = entry.previewTarget;
  const shown = [...entry.rows, ...(result?.changes.map((change) => change.after) ?? [])];
  useCurrencyReads(company, [draft.currency, ...shown.map((item) => item.currency)]);
  const irreversible = draft.kind === "cancel" || draft.kind === "reverse";
  return (
    <div className="tadj-entry">
      <ActionCommandBar
        t={t}
        locked={locked}
        previewed={!!preview}
        irreversible={irreversible}
        onRun={run}
        onClear={() => clearEntry(entry)}
      />
      <ActionErrors
        language={preferences.language}
        company={company.code}
        texts={[storageFailed && t("tinv.storageFailed"), page.isError && t("master.error")]}
        error={entry.error}
      />
      {saved.pending && uncertain && (
        <UncertainBar t={t} disabled={busy || storageFailed} onRetry={() => run(true)} />
      )}
      <CurrencyScaleFailure money={tradeMoney} language={preferences.language} />
      {receipt && <ReceiptBar t={t} receipt={receipt} />}
      <TeachingTip teaching={preferences.teaching} title={t("master.teachingTitle")}>
        {adjustmentTeaching(preferences.language, r.teaching)}
      </TeachingTip>
      <ActionGeneralTab
        view={view}
        company={company}
        language={preferences.language}
        rate={advanceFx(preview)?.rate}
        locked={locked}
      />
      <ActionAllocationTab
        view={view}
        locked={locked}
        irreversible={irreversible}
        filter={{
          text: partyFilterLabels[preferences.language],
          value: entry.partyInput,
          onChange: entry.setPartyInput,
          onApply: () => applyPartyFilter(entry),
        }}
        page={page}
      />
      {result && (
        <ActionResultTab
          t={t}
          r={r}
          company={company}
          language={preferences.language}
          money={money}
          result={result}
          preview={preview}
          previewLines={previewLines}
          interpret={
            target && !receipt && preview?.fingerprint === target.fingerprint
              ? { ...target, teaching: preferences.teaching }
              : undefined
          }
        />
      )}
    </div>
  );
}
