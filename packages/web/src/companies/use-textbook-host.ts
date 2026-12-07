import type { UseQueryResult } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { TextbookCatalogueDto } from "@erp/core/contracts/demo-textbook";
import { useCompanyPages } from "./sandbox-banner.tsx";

/** Why no sample may link yet: a list is still loading, the address names no company, a read failed. */
export type Blocked = "loading" | "missing" | "failed";

type Reads = { catalogue: UseQueryResult<TextbookCatalogueDto>; listing: boolean; known: boolean };

function blockedBy({ catalogue, listing, known }: Reads): Blocked | undefined {
  if (catalogue.isFetching || (!known && listing)) return "loading";
  if (catalogue.isError) return "failed";
  return known ? undefined : "missing";
}

/**
 * TBLINK-01 (D960): whether the catalogue's links may be built, and the sandbox a calculator opens.
 * A `?company=` counts only once the loaded company list has it — never another company instead.
 * A failed company list is the page's own alert, so only the catalogue's failure is reported here.
 * An existing company that is not a teaching sandbox keeps calculators on the catalogue's highest
 * host, else the first sandbox (FAMA-09, D880).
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
    sandboxes.find(({ code }) => code === selected)?.code ??
    catalogue.data?.hosts[0]?.company ??
    sandboxes[0]?.code;
  return { selected, active, blocked: blockedBy({ catalogue, listing: list.isFetching, known }) };
}
