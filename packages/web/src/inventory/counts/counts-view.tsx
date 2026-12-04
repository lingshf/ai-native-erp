import { lazy, Suspense, useEffect, useState } from "react";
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

const CountAiFill = lazy(() => import("./count-ai-fill.tsx"));

type ViewProps = { company: CompanyDto; language: Language; t: InventoryText };
type Opened = { draft: Draft | null; entering: boolean; fromAi: boolean };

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
 * AI-11 (D881): a command bar candidate opens as a new draft whose books are read on open.
 */
export default function CountsView({ company, language, t }: ViewProps) {
  const [params, setParams] = useSearchParams();
  const [opened, setOpened] = useState<Opened>({ draft: null, entering: false, fromAi: false });
  const enter = (draft: Draft | null, fromAi = false) =>
    setOpened({ draft, entering: true, fromAi });
  const openCount = (count: string | null) => setParams(countAddress({ count }), { replace: true });
  const count = params.get("count");
  const parts = { company, language, t };
  const { draft, entering } = opened;
  const aiFill = useCountHandoff() && (
    <Suspense fallback={null}>
      <CountAiFill
        company={company.code}
        language={language}
        current={entering && !count ? (draft?.countId ?? null) : null}
        open={(filled) => {
          enter(filled, true);
          openCount(null);
        }}
      />
    </Suspense>
  );
  if (count)
    return (
      <>
        {aiFill}
        <CountDetail
          key={count}
          {...parts}
          countId={count}
          onBack={() => openCount(null)}
          onCopy={(copy) => {
            enter(copy);
            openCount(null);
          }}
        />
      </>
    );
  if (entering)
    return (
      <>
        {aiFill}
        <CountEntry
          key={draft?.countId ?? "new"}
          {...parts}
          initial={draft ?? newDraft()}
          rebookOnOpen={opened.fromAi}
          onDone={(created) => {
            setOpened({ draft: null, entering: false, fromAi: false });
            if (created) openCount(created);
          }}
        />
      </>
    );
  return (
    <>
      {aiFill}
      <CountList {...parts} onOpen={openCount} onNew={() => enter(loadDraft(company.code))} />
    </>
  );
}
