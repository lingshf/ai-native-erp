// FAMA-07 (D863): the stubbed API behind the standard cost variance page tests; every request is
// recorded.
import { vi } from "vitest";
import type { AccountDto } from "@erp/core/contracts";
import type { VarianceRequestDto } from "@erp/core/contracts/variance";
import { shownVariances, standardCostVariances } from "@erp/core/domain";
import { ma2StandardCost, type StandardCostCase } from "@erp/core/textbook";
import { expense } from "./cvp-stub.ts";
import { company, response } from "./trade-orders-fixtures.ts";

export const varianceCodes = {
  productionCost: "1405",
  materials: "1403",
  wages: "2211",
  materialsPrice: "5401",
  materialsQuantity: "5402",
  labourRate: "5403",
  labourEfficiency: "5404",
} as const;
const account = (code: string, more: Partial<AccountDto> = {}): AccountDto => ({
  ...expense,
  code,
  name: `Account ${code}`,
  ...more,
});
const accounts = [
  ...Object.values(varianceCodes).map((code) => account(code)),
  account("5405", { active: false }),
  account("1122", { manualAllowed: false }),
];
const draftOf = ({ date, accounts: chosen }: VarianceRequestDto) => ({
  id: "00000000-0000-4000-8000-000000000007",
  revision: 0,
  sourceRef: "",
  date,
  memo: "标准成本差异：产量 1000",
  kind: "normal",
  operation: "journal",
  originalId: null,
  headerDimensions: {},
  lines: ma2StandardCost.expected.lines.map(({ role, debit, credit }) => ({
    account: chosen?.[role as keyof NonNullable<typeof chosen>] ?? "",
    debit,
    credit,
    dimensions: {},
    suspense: null,
  })),
});
/** A 400 from the endpoint with these field errors, shaped like the server's (D863). */
export const rejected = (fieldErrors: { path: string; messageKey: string }[]) =>
  response(
    {
      code: "INVALID_REQUEST",
      messageKey: "api.error.invalidRequest",
      params: {},
      fieldErrors,
      requestId: "4bf203b5-e54f-434c-9100-969da1cd7e73",
      retryable: false,
    },
    400,
  );

/** Pages after the cursor code; `filler` accounts first, so the variance codes can sit past the first page. */
function accountsPage(url: URL, filler: number) {
  const all = [
    ...Array.from({ length: filler }, (_, at) => account(`6${String(at).padStart(3, "0")}`)),
    ...accounts,
  ];
  const after = url.searchParams.get("cursor");
  const from = after ? all.findIndex((item) => item.code === after) + 1 : 0;
  const items = all.slice(from, from + Number(url.searchParams.get("limit")));
  const more = from + items.length < all.length;
  return response({ items, nextCursor: more ? (items.at(-1)?.code ?? null) : null });
}

/**
 * Serves `served` (default MA-2) with the server's own verdicts at two places; `entry` answers a
 * request that carries accounts (default: the candidate), and accounts are paged by `limit` behind
 * `filler` other accounts.
 */
export function serveVariance(
  entry?: () => Response,
  filler = 0,
  served: StandardCostCase = ma2StandardCost,
) {
  const fetcher = vi.fn<typeof fetch>(async (path, init) => {
    const url = new URL(String(path), "http://localhost");
    if (url.pathname === "/api/v1/companies")
      return response({ items: [company], nextCursor: null });
    if (url.pathname === "/api/v1/accounts") return accountsPage(url, filler);
    if (url.pathname === "/api/v1/ma/variance") {
      const request = JSON.parse(String(init?.body)) as VarianceRequestDto;
      if (request.accounts && entry) return entry();
      const { standard, actual, lines } = served.expected;
      const { variances } = standardCostVariances(served.inputs, 2);
      return response({
        ...{ company: request.company, date: request.date, currency: "CNY", scale: 2 },
        ...{ standard, actual, lines },
        variances: shownVariances(served.inputs, variances, 2),
        candidate: request.accounts ? draftOf(request) : null,
      });
    }
    if (url.pathname === "/api/v1/ai/status")
      return response({ provider: "demo", modes: ["draft", "explain", "intent", "interpret"] });
    if (url.pathname === "/api/v1/ai/interpret")
      return response({ status: "answer", text: "演示解读：MA-2" });
    return response({}, 404);
  });
  vi.stubGlobal("fetch", fetcher);
  return fetcher;
}
