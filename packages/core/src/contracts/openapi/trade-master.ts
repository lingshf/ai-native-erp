import { z } from "zod";
import { companyCodeSchema } from "../master-data.ts";
import {
  tradeAtSchema,
  tradeConfigSchema,
  tradeKindSchema,
  tradePageSchema,
  tradeQuerySchema,
  tradeWriteSchema,
} from "../trade-master.ts";

const ref = (schema: string) => ({
  content: { "application/json": { schema: { $ref: `#/components/schemas/${schema}` } } },
});
export const tradeMasterOpenApi = {
  paths: Object.fromEntries(
    tradeKindSchema.options.flatMap((kind) => [
      [
        `/api/v1/trade/${kind}`,
        Object.fromEntries(
          ["get", "post", "put"].map((method) => [
            method,
            {
              operationId: `${method}${kind}`,
              ...(method === "get"
                ? {
                    parameters: Object.entries(
                      z.toJSONSchema(tradeQuerySchema).properties ?? {},
                    ).map(([name, schema]) => ({
                      name,
                      in: "query",
                      required: name === "company",
                      schema,
                    })),
                  }
                : { requestBody: { required: true, ...ref("TradeWrite") } }),
              responses: {
                [method === "post" ? 201 : 200]: {
                  description:
                    "Company-scoped trade configuration; revision CAS and immutable history.",
                  ...ref(method === "get" ? "TradePage" : "TradeConfig"),
                },
                ...Object.fromEntries(
                  [400, 403, 404, 405, 409, 415, 500, 503].map((status) => [
                    status,
                    { description: "Explicit safe error.", ...ref("ErrorResponse") },
                  ]),
                ),
              },
            },
          ]),
        ),
      ],
      [
        `/api/v1/trade/${kind}/{code}`,
        {
          get: {
            operationId: `get${kind}At`,
            parameters: [
              {
                name: "code",
                in: "path",
                required: true,
                schema: z.toJSONSchema(companyCodeSchema),
              },
              ...Object.entries(z.toJSONSchema(tradeAtSchema).properties ?? {}).map(
                ([name, schema]) => ({
                  name,
                  in: "query",
                  required: name === "company",
                  schema,
                }),
              ),
            ],
            responses: {
              200: {
                description:
                  "Current or recorded-at historical configuration, including disabled records.",
                ...ref("TradeConfig"),
              },
              ...Object.fromEntries(
                [400, 403, 404, 405, 500, 503].map((status) => [
                  status,
                  { description: "Explicit safe error.", ...ref("ErrorResponse") },
                ]),
              ),
            },
          },
        },
      ],
    ]),
  ),
  schemas: {
    TradeConfig: z.toJSONSchema(tradeConfigSchema),
    TradeWrite: z.toJSONSchema(tradeWriteSchema),
    TradePage: z.toJSONSchema(tradePageSchema),
  },
};
