import { useMutation, useQuery } from "@tanstack/react-query";
import {
  type CvpActualsRequestDto,
  type CvpInputsDto,
  cvpActualsResultSchema,
  cvpResultSchema,
} from "@erp/core/contracts/management-accounting";
import { accountsPageSchema, periodsPageSchema } from "@erp/core/contracts/master-data";
import { tradePageSchema } from "@erp/core/contracts/trade-master";
import { masterRequest } from "../master-data-client.ts";

/** FAMA-03 (D857): the pure CVP calculation; nothing is stored. */
export function useCvpCalculation() {
  return useMutation({
    mutationFn: (inputs: CvpInputsDto) =>
      masterRequest("/api/v1/ma/cvp", cvpResultSchema, { method: "POST", body: inputs }),
  });
}

/** FAMA-03 (D857): one product's month from the books, read only. */
export function useCvpActuals() {
  return useMutation({
    mutationFn: (request: CvpActualsRequestDto) =>
      masterRequest("/api/v1/ma/cvp/actuals", cvpActualsResultSchema, {
        method: "POST",
        body: request,
      }),
  });
}

/** The months, stock products and active expense accounts the actuals form offers. */
export function useCvpOptions(company: string) {
  const query = `company=${encodeURIComponent(company)}`;
  const periods = useQuery({
    queryKey: ["cvp-periods", company],
    queryFn: ({ signal }) =>
      masterRequest(`/api/v1/periods?${query}&limit=100`, periodsPageSchema, { signal }),
  });
  const products = useQuery({
    queryKey: ["cvp-products", company],
    queryFn: ({ signal }) =>
      masterRequest(`/api/v1/trade/tradeProduct?${query}&limit=500`, tradePageSchema, { signal }),
  });
  const accounts = useQuery({
    queryKey: ["cvp-accounts", company],
    queryFn: ({ signal }) =>
      masterRequest(`/api/v1/accounts?${query}&limit=500`, accountsPageSchema, { signal }),
  });
  return {
    months: (periods.data?.items ?? []).map((period) => period.month).reverse(),
    products: (products.data?.items ?? []).filter(
      (item) => item.active && item.kind === "tradeProduct" && item.data.type === "stock",
    ),
    accounts: (accounts.data?.items ?? []).filter(
      (account) => account.active && account.category === "EXPENSE",
    ),
  };
}
export type CvpOptions = ReturnType<typeof useCvpOptions>;
