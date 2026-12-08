import { lazy, Suspense, useEffect, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { companiesPageSchema, type CompanyDto } from "@erp/core/contracts/master-data";
import { masterRequest } from "./master-data-client.ts";
import { CurrencyScaleFailure } from "./fx/currency-scale-failure.tsx";
import { useCurrencyReads, useTradeMoney } from "./trade-money.ts";
import { label, type Preferences } from "./ui/index.ts";
import { settlementTeaching } from "./ui/trade-settlement-teaching.ts";
import { useInvoiceLeaveGuard } from "./trade-invoices/use-invoice-leave-guard.ts";
import { MessageBar, PageHeader, TeachingTip } from "./ui/components/index.tsx";
import type { Guard, Key } from "./trade-settlements/settlement-model.ts";
import { useSettlementDraft } from "./trade-settlements/use-settlement-draft.ts";
import { useOpenItems } from "./trade-settlements/use-open-items.ts";
import {
  changeCommand,
  confirmSettlement,
  runPreview,
  type SettlementContext,
} from "./trade-settlements/settlement-commands.ts";
import { SettlementCommandBar } from "./trade-settlements/settlement-command-bar.tsx";
import {
  SettlementErrorBars,
  SettlementReceiptBar,
  SettlementUncertainBar,
} from "./trade-settlements/settlement-messages.tsx";
import { SettlementGeneralTab } from "./trade-settlements/settlement-general-tab.tsx";
import { SettlementAllocationTab } from "./trade-settlements/settlement-allocation-tab.tsx";
import { SettlementResultTab } from "./trade-settlements/settlement-result-tab.tsx";
import "./pages/trade-settlements.css";
import { CompanySwitcher, activeCompany } from "./companies/company-switcher.tsx";
import { hasAiHandoff, watchAiHandoff } from "./ai-handoff.ts";

const SettlementAiSuggest = lazy(() => import("./trade-settlements/settlement-ai-suggest.tsx"));
const SettlementAiFill = lazy(() => import("./trade-settlements/settlement-ai-fill.tsx"));

/** AI-13 (D906): true from the first pending settlement hand-off on, so the fill loads only then. */
function useSettlementHandoff() {
  const [seen, setSeen] = useState(() => hasAiHandoff("tradeSettlements"));
  useEffect(() => {
    if (!seen) return watchAiHandoff(() => setSeen(hasAiHandoff("tradeSettlements")));
  }, [seen]);
  return seen;
}
export function TradeSettlements({ preferences }: { preferences: Preferences }) {
  const t = (key: Exclude<Parameters<typeof label>[1], "shell.httpError">) =>
    label(preferences.language, key);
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
    <section className="page trade-settlements">
      <PageHeader
        title={t("tset.title")}
        description={t("tset.description")}
        context={
          <>
            <CompanySwitcher
              id="tset-company"
              label={t("master.company")}
              language={preferences.language}
              companies={rows}
              value={company?.code ?? ""}
              disabled={guard.busy}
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
      <MessageBar tone="info">{t("tset.boundary")}</MessageBar>
      {companies.isError && (
        <MessageBar tone="danger" role="alert">
          {t("master.error")}
        </MessageBar>
      )}
      {company && (
        <SettlementEntry
          key={company.code}
          company={company}
          preferences={preferences}
          onGuard={setGuard}
        />
      )}
    </section>
  );
}

function SettlementEntry({
  company,
  preferences,
  onGuard,
}: {
  company: CompanyDto;
  preferences: Preferences;
  onGuard: (guard: Guard) => void;
}) {
  const t = (key: Key) => label(preferences.language, key);
  const tradeMoney = useTradeMoney(company, preferences.language);
  const draft = useSettlementDraft(company, onGuard);
  const { command, locked, saved, busy, storageFailed, uncertain, receipt, result } = draft;
  // Settlement amounts are in the document currency unless a row names its own (FX-08b).
  const money = (minor: number, currency = command.currency) => tradeMoney.money(minor, currency);
  useCurrencyReads(company, [command.currency]);
  const openItems = useOpenItems(company, command.currency);
  const entry: SettlementContext = { ...draft, company, t, page: openItems.page };
  const confirm = () => confirmSettlement(entry);
  // AI-08 (D866): the button's words stay inline so the route grows by the lazy entry only.
  const [ai, setAi] = useState(false);
  // The AI notice lives and dies with the suggested items, not with the panel.
  const [aiItems, setAiItems] = useState<unknown>();
  const handoff = useSettlementHandoff();
  const zh = preferences.language === "zh";
  return (
    <div className="tset-entry">
      {handoff && (
        <Suspense fallback={null}>
          <SettlementAiFill entry={entry} language={preferences.language} />
        </Suspense>
      )}
      {aiItems === command.items && (
        <MessageBar tone="warning">
          {zh
            ? "由 AI 建议，请核对后再预览和保存"
            : "Suggested by AI. Check it before you preview and save."}
        </MessageBar>
      )}
      <SettlementCommandBar
        t={t}
        previewDisabled={locked || command.items.length === 0}
        confirmDisabled={locked || !draft.preview}
        onPreview={() => runPreview(entry)}
        onConfirm={confirm}
      />
      {command.party && command.currency && (
        <>
          <button
            type="button"
            className="btn btn-secondary"
            aria-expanded={ai}
            onClick={() => setAi(!ai)}
          >
            ✦ {zh ? "AI 建议核销" : "AI settlement suggestion"}
          </button>
          {ai && (
            <Suspense fallback={null}>
              <SettlementAiSuggest
                entry={entry}
                money={money}
                language={preferences.language}
                close={() => setAi(false)}
                applied={setAiItems}
              />
            </Suspense>
          )}
        </>
      )}
      <SettlementErrorBars
        language={preferences.language}
        company={company.code}
        messages={[
          storageFailed && t("tinv.storageFailed"),
          openItems.page.isError && t("master.error"),
          draft.error,
        ]}
      />
      {saved.pending && uncertain && (
        <SettlementUncertainBar t={t} retryDisabled={busy || storageFailed} onRetry={confirm} />
      )}
      {receipt && <SettlementReceiptBar t={t} receipt={receipt} />}
      <TeachingTip teaching={preferences.teaching} title={t("master.teachingTitle")}>
        {settlementTeaching(preferences.language, t("tset.teaching"))}
      </TeachingTip>
      <SettlementGeneralTab
        t={t}
        company={company}
        language={preferences.language}
        command={command}
        rate={draft.preview?.fx?.rate}
        locked={locked}
        onChange={(next) => changeCommand(entry, next)}
      />
      <CurrencyScaleFailure money={tradeMoney} language={preferences.language} />
      <SettlementAllocationTab
        t={t}
        money={money}
        company={company}
        command={command}
        locked={locked}
        openItems={openItems}
        onChange={(next) => changeCommand(entry, next)}
      />
      {result && (
        <SettlementResultTab
          t={t}
          company={company}
          language={preferences.language}
          money={money}
          result={result}
          interpret={
            result === draft.preview && !locked && !draft.previewFailed
              ? { command, fingerprint: result.fingerprint, teaching: preferences.teaching }
              : undefined
          }
        />
      )}
    </div>
  );
}
