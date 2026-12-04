import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { companySchema, type CompanyDto } from "@erp/core/contracts/master-data";
import {
  textbookCatalogueSchema,
  textbookGeneratedSchema,
} from "@erp/core/contracts/demo-textbook";
import { MasterDataFailure, masterRequest } from "../master-data-client.ts";
import type { CompanyText } from "../ui/company-labels.ts";

export type CompanyInput = Omit<CompanyDto, "revision" | "sandbox"> & { sandbox: boolean };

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

/**
 * FAMA-02b (D842), FAMA-09 (D880): creates the next three teaching-sample companies, then re-reads
 * every query (companies and which samples they host), also after a failure, which may leave completed and
 * incomplete sandbox companies behind (D856 ⑪).
 */
export function useGenerateTextbook() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () =>
      masterRequest("/api/v1/demo/textbook", textbookGeneratedSchema, {
        method: "POST",
        body: {},
      }),
    onSettled: () => client.invalidateQueries(),
  });
}

/** A teaching-sample company: a sandbox whose code the generator allocated (`TBnn`). */
export const isTextbookCompany = (company: CompanyDto) =>
  company.sandbox && /^TB\d{2,}$/u.test(company.code);

/**
 * A code or currency-scale clash is the server's 409 CONFLICT (D856 ④); a rejected input and any
 * other failure keep the shared master-data texts. Not imported from the accounts page, which would
 * split its messages into a chunk shared with this page.
 */
/**
 * A generation that failed after creating a company names it and the companies already complete
 * (D885: `completedCompanies` is comma-joined, possibly empty); otherwise as `failureText`.
 */
export function generateFailureText(error: unknown, t: CompanyText) {
  const params = error instanceof MasterDataFailure ? error.detail?.params : undefined;
  const code = params?.incompleteCompany;
  const list = String(params?.completedCompanies ?? "").replaceAll(",", t("tb.separator"));
  if (typeof code !== "string") return failureText(error, t);
  return t("tb.incomplete", { code }) + (list && t("tb.completed", { list }));
}

export function failureText(error: unknown, t: CompanyText) {
  if (!(error instanceof MasterDataFailure)) return t("master.error");
  if (error.status === 409 && error.detail?.code === "CONFLICT") return t("co.conflict");
  return t(error.kind === "invalid" || error.status === 400 ? "master.invalid" : "master.error");
}
