import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { Language } from "../../ui/index.ts";
import type { InventoryText } from "../../ui/inventory-labels.ts";
import { hasAiHandoff, watchAiHandoff } from "../../ai-handoff.ts";
import { CountDetail } from "./count-detail.tsx";
import { type Draft, loadDraft, newDraft } from "./count-draft.ts";
import { CountEntry } from "./count-entry.tsx";
import { countAddress } from "./count-link.ts";
import { CountList } from "./count-list.tsx";
import { readOnHand } from "./use-counts.ts";
import { LazyCountAiFill } from "./count-tabs.tsx";

type ViewProps = {
  company: CompanyDto;
  language: Language;
  t: InventoryText;
};
type Opened = { draft: Draft | null };
const tools = { loadDraft, newDraft, readOnHand };
export type CountTools = typeof tools;

/** True from the first count hand-off on; until then the AI fill chunk is not loaded at all. */
function useCountHandoff() {
  const [seen, setSeen] = useState(() => hasAiHandoff("inventoryCounts"));
  useEffect(() => {
    if (!seen) return watchAiHandoff(() => setSeen(hasAiHandoff("inventoryCounts")));
  }, [seen]);
  return seen;
}

/**
 * INV-18 stock counts: the list, a draft being entered, or the count named by `count` in the
 * address. Only the open count lives in the address (replace); the draft lives in sessionStorage.
 * AI-11 (D881): a command bar candidate opens as a new draft, its books read on its date.
 */
export default function CountsView({ company, language, t }: ViewProps) {
  const [params, setParams] = useSearchParams();
  // The draft being entered (null: a new one), or null when the list or a count is shown.
  const [opened, setOpened] = useState<Opened | null>(null);
  const handoff = useCountHandoff();
  const openCount = (count: string | null) => setParams(countAddress({ count }), { replace: true });
  const enter = (draft: Draft) => {
    setOpened({ draft });
    openCount(null);
  };
  const count = params.get("count");
  const parts = { company, language, t };
  const view = count ? (
    <CountDetail
      key={count}
      {...parts}
      countId={count}
      onBack={() => openCount(null)}
      onCopy={enter}
    />
  ) : opened ? (
    <CountEntry
      key={opened.draft?.countId}
      {...parts}
      initial={opened.draft ?? newDraft()}
      onDone={(created) => {
        setOpened(null);
        if (created) openCount(created);
      }}
    />
  ) : (
    <CountList
      {...parts}
      onOpen={openCount}
      onNew={() => setOpened({ draft: loadDraft(company.code) })}
    />
  );
  return (
    <>
      {handoff && (
        <Suspense fallback={null}>
          <LazyCountAiFill
            company={company.code}
            language={language}
            current={opened && !count ? (opened.draft?.countId ?? null) : null}
            open={enter}
            tools={tools}
          />
        </Suspense>
      )}
      {view}
    </>
  );
}
