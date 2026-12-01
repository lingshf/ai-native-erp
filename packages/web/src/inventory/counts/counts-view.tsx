import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { Language } from "../../ui/index.ts";
import type { InventoryText } from "../../ui/inventory-labels.ts";
import { CountDetail } from "./count-detail.tsx";
import { type Draft, loadDraft, newDraft } from "./count-draft.ts";
import { CountEntry } from "./count-entry.tsx";
import { countAddress } from "./count-link.ts";
import { CountList } from "./count-list.tsx";

type ViewProps = { company: CompanyDto; language: Language; t: InventoryText };

/**
 * INV-18 stock counts: the list, a draft being entered, or the count named by `count` in the
 * address. Only the open count lives in the address (replace); the draft lives in sessionStorage.
 */
export default function CountsView({ company, language, t }: ViewProps) {
  const [params, setParams] = useSearchParams();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [entering, setEntering] = useState(false);
  const openCount = (count: string | null) => setParams(countAddress({ count }), { replace: true });
  const count = params.get("count");
  const parts = { company, language, t };
  if (count)
    return (
      <CountDetail
        key={count}
        {...parts}
        countId={count}
        onBack={() => openCount(null)}
        onCopy={(copy) => {
          setDraft(copy);
          setEntering(true);
          openCount(null);
        }}
      />
    );
  if (entering)
    return (
      <CountEntry
        {...parts}
        initial={draft ?? newDraft()}
        onDone={(created) => {
          setDraft(null);
          setEntering(false);
          if (created) openCount(created);
        }}
      />
    );
  return (
    <CountList
      {...parts}
      onOpen={openCount}
      onNew={() => {
        setDraft(loadDraft(company.code));
        setEntering(true);
      }}
    />
  );
}
