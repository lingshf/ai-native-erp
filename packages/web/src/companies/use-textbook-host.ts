import type { UseQueryResult } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { TextbookCatalogueDto } from "@erp/core/contracts/demo-textbook";
import { useCompanyPages } from "./sandbox-banner.tsx";

/**
 * Why no sample may link yet: a list is still loading, the address names a company not on the pages
 * loaded so far (`unlisted`) or on none of them (`missing`), or a read failed.
 */
export type Blocked = "loading" | "unlisted" | "missing" | "failed";

type Reads = {
  catalogue: UseQueryResult<TextbookCatalogueDto>;
  list: ReturnType<typeof useCompanyPages>;
  known: boolean;
};

function blockedBy({ catalogue, list, known }: Reads): Blocked | undefined {
  if (catalogue.isFetching || (!known && list.isFetching)) return "loading";
  if (catalogue.isError) return "failed";
  if (known) return undefined;
  return list.hasNextPage ? "unlisted" : "missing";
}

/**
 * TBLINK-01 (D960): whether the catalogue's links may be built, and the sandbox a calculator opens.
 * A `?company=` counts only once a loaded page has it; until the last page is loaded, a code not
 * found yet is `unlisted`, never `missing`. Without `?company=`, calculators open the catalogue's
 * highest host, else the first sandbox (FAMA-09, D880); with one that is not a teaching sandbox
 * they open nothing rather than another company. A failed company list is the page's own alert.
 */
export function useTextbookHost(
  sandboxes: readonly CompanyDto[],
  catalogue: UseQueryResult<TextbookCatalogueDto>,
) {
  const [params] = useSearchParams();
  const list = useCompanyPages();
  const selected = params.get("company");
  const known =
    selected === null ||
    Boolean(list.data?.pages.some(({ items }) => items.some(({ code }) => code === selected)));
  const active =
    selected === null
      ? (catalogue.data?.hosts[0]?.company ?? sandboxes[0]?.code)
      : sandboxes.find(({ code }) => code === selected)?.code;
  return {
    selected,
    active,
    /** An existing `?company=` that is not a teaching sandbox, so calculators open nothing. */
    away: known && !active ? (selected ?? undefined) : undefined,
    blocked: blockedBy({ catalogue, list, known }),
    more: () => void list.fetchNextPage(),
  };
}
