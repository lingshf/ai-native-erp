import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  companiesPageSchema,
  companySchema,
  type CompanyDto,
} from "@erp/core/contracts/master-data";
import {
  textbookCatalogueSchema,
  textbookGeneratedSchema,
} from "@erp/core/contracts/demo-textbook";
import { masterRequest } from "../master-data-client.ts";
import { failure } from "../accounts/account-messages.ts";
import type { CompanyText } from "../ui/company-labels.ts";

export type CompanyInput = Omit<CompanyDto, "revision" | "sandbox"> & { sandbox: boolean };

/** Every company, a page of 100 at a time; shares its cache with the other pages' company lists. */
export function useCompanyPages() {
  return useInfiniteQuery({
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
}

/** FAMA-02b (D842): creates a company, then re-reads every company list. */
export function useCreateCompany() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: CompanyInput) =>
      masterRequest("/api/v1/companies", companySchema, { method: "POST", body: input }),
    onSuccess: () => client.invalidateQueries({ queryKey: ["companies"] }),
  });
}

export function useTextbookCatalogue() {
  return useQuery({
    queryKey: ["demo-textbook"],
    queryFn: ({ signal }) =>
      masterRequest("/api/v1/demo/textbook", textbookCatalogueSchema, { signal }),
    staleTime: Number.POSITIVE_INFINITY,
  });
}

/** FAMA-02b (D842): creates the next teaching-sample company TBnn, then re-reads the companies. */
export function useGenerateTextbook() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () =>
      masterRequest("/api/v1/demo/textbook", textbookGeneratedSchema, {
        method: "POST",
        body: {},
      }),
    onSuccess: () => client.invalidateQueries({ queryKey: ["companies"] }),
  });
}

/** A teaching-sample company: a sandbox whose code the generator allocated (`TBnn`). */
export const isTextbookCompany = (company: CompanyDto) =>
  company.sandbox && /^TB\d{2,}$/u.test(company.code);

/** A code or currency-scale clash is the server's 409 CONFLICT; any other failure keeps its shared text. */
export function failureText(error: unknown, t: CompanyText) {
  const key = failure(error);
  return t(key === "master.conflict" ? "co.conflict" : key);
}
