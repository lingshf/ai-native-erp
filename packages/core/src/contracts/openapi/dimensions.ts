import { z } from "zod";
import {
  dimensionConfigSchema,
  dimensionPageSchema,
  dimensionQuerySchema,
  dimensionWriteSchema,
} from "../dimensions.ts";

export const dimensionsOpenApi = {
  paths: {
    "/api/v1/dimensions": {
      get: {
        operationId: "listDimensions",
        parameters: Object.entries(z.toJSONSchema(dimensionQuerySchema).properties ?? {}).map(
          ([name, schema]) => ({ name, in: "query", required: name === "company", schema }),
        ),
        responses: Object.fromEntries(
          [200, 400, 403, 404, 405, 500, 503].map((status) => [
            status,
            {
              description: "Bounded Local dimension configuration.",
              content: {
                "application/json": {
                  schema: {
                    $ref: `#/components/schemas/${status === 200 ? "DimensionPage" : "ErrorResponse"}`,
                  },
                },
              },
            },
          ]),
        ),
      },
      ...Object.fromEntries(
        ["post", "put"].map((method) => [
          method,
          {
            operationId: `${method}DimensionConfiguration`,
            requestBody: {
              required: true,
              content: {
                "application/json": { schema: { $ref: "#/components/schemas/DimensionWrite" } },
              },
            },
            responses: Object.fromEntries(
              [method === "post" ? 201 : 200, 400, 403, 404, 405, 409, 415, 500, 503].map(
                (status) => [
                  status,
                  {
                    description:
                      "Revision CAS and immutable history; field errors preserve drafts.",
                    content: {
                      "application/json": {
                        schema: {
                          $ref: `#/components/schemas/${status < 300 ? "DimensionConfiguration" : "ErrorResponse"}`,
                        },
                      },
                    },
                  },
                ],
              ),
            ),
          },
        ]),
      ),
    },
  },
  schemas: Object.fromEntries(
    Object.entries({
      DimensionWrite: dimensionWriteSchema,
      DimensionConfiguration: dimensionConfigSchema,
      DimensionPage: dimensionPageSchema,
    }).map(([name, schema]) => [name, z.toJSONSchema(schema, { target: "draft-2020-12" })]),
  ),
};
