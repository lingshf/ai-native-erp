import { z } from "zod";
import { ledgerQuerySchema, ledgerSchema, reportQuerySchema, reportSchema } from "../reports.ts";

const routes = Object.fromEntries(
  ["trial", "income", "balance-sheet", "reconciliation"].map((kind) => [
    `/api/v1/reports/${kind}`,
    { query: reportQuerySchema, schema: "LedgerReport" },
  ]),
);
export const reportsOpenApi = {
  paths: Object.fromEntries(
    Object.entries({
      ...routes,
      "/api/v1/ledger": { query: ledgerQuerySchema, schema: "LedgerPage" },
    }).map(([path, value]) => {
      const query = z.toJSONSchema(value.query, { target: "draft-2020-12" });
      return [
        path,
        {
          get: {
            operationId: `get${path.split("/").at(-1)?.replaceAll("-", "_")}`,
            parameters: Object.entries(query.properties ?? {}).map(([name, schema]) => ({
              name,
              in: "query",
              required: query.required?.includes(name) ?? false,
              schema,
            })),
            responses: Object.fromEntries(
              [200, 400, 403, 404, 405, 409, 500, 503].map((status) => [
                String(status),
                {
                  description:
                    status === 200
                      ? "Live SQLite ledger, exact integer minor units."
                      : "Explicit query error.",
                  content: {
                    "application/json": {
                      schema: {
                        $ref: `#/components/schemas/${status === 200 ? value.schema : "ErrorResponse"}`,
                      },
                    },
                  },
                },
              ]),
            ),
          },
        },
      ];
    }),
  ),
  schemas: {
    LedgerReport: z.toJSONSchema(reportSchema, { target: "draft-2020-12" }),
    LedgerPage: z.toJSONSchema(ledgerSchema, { target: "draft-2020-12" }),
  },
};
