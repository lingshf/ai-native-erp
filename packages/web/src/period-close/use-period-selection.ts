import { useCallback, useEffect, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import {
  companiesPageSchema,
  periodsPageSchema,
  type CompanyDto,
  type PeriodDto,
} from "@erp/core/contracts/master-data";
import { masterRequest } from "../master-data-client.ts";
import { activeCompany } from "../companies/company-switcher.tsx";

/** Months the list may page through to reach a linked month (ten pages), past any real ledger. */
const LINK_MONTH_CAP = 1000;

function useCompanyPeriods(params: URLSearchParams) {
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
  const items = companies.data?.pages.flatMap((page) => page.items) ?? [];
  const company = activeCompany(items, params.get("company"));
  const periods = useInfiniteQuery({
    queryKey: ["close-periods", company?.code],
    meta: { company: company?.code },
    enabled: !!company,
    initialPageParam: "",
    queryFn: ({ pageParam, signal }) =>
      masterRequest(
        `/api/v1/periods?company=${encodeURIComponent(company?.code ?? "")}&limit=100${pageParam ? `&cursor=${pageParam}` : ""}`,
        periodsPageSchema,
        { signal },
      ),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
  const months = periods.data?.pages.flatMap((page) => page.items) ?? [];
  const linked = params.get("month");
  const period = months.find(
    (item) =>
      item.month ===
      (linked ?? months.find((row) => row.status === "open")?.month ?? months.at(-1)?.month),
  );
  // A deep link's month can lie past the loaded pages: page on until it appears, capped.
  const paging =
    !!linked && !period && !periods.error && periods.hasNextPage && months.length < LINK_MONTH_CAP;
  useEffect(() => {
    if (paging && !periods.isFetching) void periods.fetchNextPage();
  });
  // Still looking (first load or capped paging): neither invalid nor failed yet. A disabled
  // query (no company) is not loading.
  const searching = companies.isPending || periods.isLoading || paging;
  return { companies, items, company, periods, months, period, searching };
}

export function usePeriodSelection() {
  const [params, setParams] = useSearchParams();
  const [locked, setLocked] = useState(false);
  const [admissionLocked, setAdmissionLocked] = useState(false);
  const [admissionSaved, setAdmissionSaved] = useState<{ company: string; month: string } | null>(
    null,
  );
  const [held, setHeld] = useState<{ company: CompanyDto; period: PeriodDto } | null>(null);
  const { companies, items, company, periods, months, period, searching } =
    useCompanyPeriods(params);
  // While the wizard runs, hold the period it started on so a refetched list cannot swap it out.
  const lock = useCallback(
    (value: boolean) => {
      if (value && company && period) setHeld((current) => current ?? { company, period });
      if (!value) setHeld(null);
      setLocked(value);
    },
    [company, period],
  );
  const selectedCompany = held?.company ?? company,
    selectedPeriod = held?.period ?? period;
  const companyOptions =
    held && !items.some((item) => item.code === held.company.code)
      ? [held.company, ...items]
      : items;
  const periodOptions =
    held && !months.some((item) => item.month === held.period.month)
      ? [held.period, ...months]
      : months;
  const error = companies.error ?? periods.error;
  const selectionLocked = locked || admissionLocked;
  return {
    setParams,
    companies,
    company,
    periods,
    months,
    period,
    searching,
    held,
    locked,
    admissionLocked,
    setAdmissionLocked,
    admissionSaved,
    setAdmissionSaved,
    lock,
    selectedCompany,
    selectedPeriod,
    companyOptions,
    periodOptions,
    error,
    selectionLocked,
  };
}

export type PeriodSelection = ReturnType<typeof usePeriodSelection>;
