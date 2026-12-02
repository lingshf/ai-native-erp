import { useMutation } from "@tanstack/react-query";
import {
  type CvpActualsRequestDto,
  type CvpInputsDto,
  cvpActualsResultSchema,
  cvpResultSchema,
} from "@erp/core/contracts/management-accounting";
import { accountsPageSchema } from "@erp/core/contracts/master-data";
import { tradePageSchema } from "@erp/core/contracts/trade-master";
import { masterRequest } from "../master-data-client.ts";
import { listMore, pageItems, useMonths, usePages } from "./use-pages.ts";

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

/**
 * The months, stock products and active expense accounts the actuals form offers. Products and
 * accounts load more on request; what has loaded stays usable when a page fails.
 */
export function useCvpOptions(company: string) {
  const products = usePages("/api/v1/trade/tradeProduct", company, tradePageSchema);
  const accounts = usePages("/api/v1/accounts", company, accountsPageSchema);
  return {
    ...useMonths(company),
    products: pageItems(products).filter(
      (item) => item.active && item.kind === "tradeProduct" && item.data.type === "stock",
    ),
    moreProducts: listMore(products),
    accounts: pageItems(accounts).filter(
      (account) => account.active && account.category === "EXPENSE",
    ),
    moreAccounts: listMore(accounts),
  };
}
export type CvpOptions = ReturnType<typeof useCvpOptions>;
