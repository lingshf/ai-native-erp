import type { DimensionDto } from "@erp/core/contracts/dimensions";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import { type InfiniteData, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { usePinnedRowPanel } from "../ai-interpret/use-row-panel.ts";
import type { Language } from "../ui/index.ts";
import { DimensionActions } from "./dimension-actions.tsx";
import { DimensionEditor } from "./dimension-editor.tsx";
import { Notice } from "./dimension-failure.tsx";
import { DimensionTable } from "./dimension-table.tsx";
import type { Kind, T } from "./dimension-types.ts";
import { LoadMoreButton } from "./load-more-button.tsx";
import { pageItems } from "./page-items.ts";
import { useDimensionPage } from "./use-dimension-page.ts";

export function DimensionPane({
  company,
  kind,
  dimension,
  teaching,
  language,
  t,
}: {
  company: CompanyDto;
  kind: Kind;
  dimension: string;
  teaching: boolean;
  language: Language;
  t: T;
}) {
  const [editing, setEditing] = useState<DimensionDto | null | undefined>();
  const client = useQueryClient();
  const queryKey = ["dimensions", company.code, kind, dimension];
  // TLIST-04 re-reads page one only; AI-29 (D1121 ⑤) keeps it on screen meanwhile, so an open ✦
  // panel whose row is still listed stays and is not resent.
  const refresh = () => {
    client.setQueryData<InfiniteData<unknown>>(
      queryKey,
      (data) => data && { pages: data.pages.slice(0, 1), pageParams: data.pageParams.slice(0, 1) },
    );
    void client.refetchQueries({ queryKey, exact: true });
  };
  const page = useDimensionPage(company.code, kind, dimension);
  const rows = pageItems(page.data);
  // AI-29 (D1121 ⑤, D1123): one ✦ panel per pane; its row stays rendered while scrolled away.
  const { slot, view } = usePinnedRowPanel(company.code, rows);
  return (
    <>
      <DimensionActions
        editing={editing !== undefined}
        onNew={() => setEditing(null)}
        onRefresh={refresh}
        t={t}
      />
      {page.isPending && <p role="status">{t("master.loading")}</p>}
      {page.isError && <Notice error={page.error} t={t} retry={() => void page.refetch()} />}
      <DimensionTable
        kind={kind}
        rows={rows}
        view={view}
        empty={Boolean(page.data) && rows.length === 0}
        onEdit={setEditing}
        t={t}
        interpret={{ company, teaching, language, slot }}
      />
      <LoadMoreButton pages={page} className="btn btn-secondary ui-master-more" t={t} />
      {editing !== undefined && (
        <DimensionEditor
          key={editing ? `${editing.code}:${editing.revision}` : "new"}
          company={company}
          kind={kind}
          dimension={dimension}
          initial={editing}
          t={t}
          close={() => setEditing(undefined)}
        />
      )}
    </>
  );
}
