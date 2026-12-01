import { z } from "zod";
import {
  tradeItemDetailSchema,
  tradeReconciliationSchema,
  tradeReportQuerySchema,
  tradeReportSchema,
  tradeReportingScopeSchema,
} from "../trade-reporting.ts";

function get(operationId: string, schema: string, query: z.ZodObject, item = false) {
  const json = z.toJSONSchema(query);
  return {
    get: {
      operationId,
      parameters: [
        ...(item
          ? [{ name: "itemId", in: "path", required: true, schema: z.toJSONSchema(z.uuidv4()) }]
          : []),
        ...Object.entries(json.properties ?? {}).map(([name, schema]) => ({
          name,
          in: "query",
          required: json.required?.includes(name) ?? false,
          schema,
        })),
      ],
      responses: Object.fromEntries(
        [200, 400, 403, 404, 405, 409, 500, 503].map((status) => [
          status,
          {
            description:
              status === 200
                ? "Read-only saved trade facts. Historical and current versions are distinct; reconciliation covers all company parties, debit minus credit."
                : "Explicit safe error.",
            content: {
              "application/json": {
                schema: {
                  $ref: `#/components/schemas/${status === 200 ? schema : "ErrorResponse"}`,
                },
              },
            },
          },
        ]),
      ),
    },
  };
}
export const tradeReportingOpenApi = {
  paths: {
    "/api/v1/trade/reports/open-items": get(
      "tradeOpenItemsReport",
      "TradeReport",
      tradeReportQuerySchema,
    ),
    "/api/v1/trade/reports/reconciliation": get(
      "tradeReconciliation",
      "TradeReconciliation",
      tradeReportingScopeSchema,
    ),
    "/api/v1/trade/reports/open-items/{itemId}": get(
      "tradeOpenItemDetail",
      "TradeItemDetail",
      tradeReportingScopeSchema,
      true,
    ),
  },
  schemas: {
    TradeReport: z.toJSONSchema(tradeReportSchema),
    TradeReconciliation: z.toJSONSchema(tradeReconciliationSchema),
    TradeItemDetail: z.toJSONSchema(tradeItemDetailSchema),
  },
};
