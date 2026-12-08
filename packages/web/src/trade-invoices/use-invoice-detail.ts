import { useQuery } from "@tanstack/react-query";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import { tradeInvoiceDetailSchema } from "@erp/core/contracts/trade-documents";
import { masterRequest, MasterDataFailure } from "../master-data-client.ts";

/** Query key of one invoice's detail; every open fetches it again (staleTime 0, gcTime 0). */
export const invoiceDetailKey = (company: string, documentId: string) =>
  ["trade-invoice", company, documentId] as const;

// Same lowercase UUIDv4 rule as packages/infra/src/http/trade-document-http.ts: others cannot exist.
const documentIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u;

/** One invoice's detail read, with how a failure is reported. */
export function useInvoiceDetail(company: CompanyDto, documentId: string) {
  // A malformed id from the address is reported as not found without a request.
  const wellFormed = documentIdPattern.test(documentId);
  const detail = useQuery({
    queryKey: invoiceDetailKey(company.code, documentId),
    staleTime: 0,
    gcTime: 0,
    enabled: wellFormed,
    queryFn: ({ signal }) =>
      masterRequest(
        `/api/v1/trade/invoices/${encodeURIComponent(documentId)}?company=${encodeURIComponent(company.code)}`,
        tradeInvoiceDetailSchema,
        { signal },
      ),
  });
  const notFound =
    !wellFormed || (detail.error instanceof MasterDataFailure && detail.error.status === 404);
  const code = detail.error instanceof MasterDataFailure ? detail.error.detail?.code : undefined;
  return { detail, wellFormed, notFound, code };
}
