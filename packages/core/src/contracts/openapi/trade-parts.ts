import { z } from "zod";

/** OpenAPI building blocks shared by the trade, inventory, FX and tax contracts. */
const ref = (schema: string) => ({
  content: { "application/json": { schema: { $ref: `#/components/schemas/${schema}` } } },
});
const errors = (statuses: readonly number[]) =>
  Object.fromEntries(
    statuses.map((status) => [
      status,
      { description: "Explicit safe error.", ...ref("ErrorResponse") },
    ]),
  );
const query = (schema: z.ZodObject) =>
  Object.entries(z.toJSONSchema(schema).properties ?? {}).map(([name, value]) => ({
    name,
    in: "query",
    required: name === "company",
    schema: value,
  }));
const pathParam = (name: string, schema: z.ZodType) => ({
  name,
  in: "path",
  required: true,
  schema: z.toJSONSchema(schema),
});
export const tradeOpenApiParts = { ref, errors, query, pathParam };
