import { z } from "zod";
import { insightsQuerySchema, insightsSchema } from "../insights.ts";

/** AI-05 (D839): the home page's deterministic "needs attention" list. Read-only. */
export const insightsOpenApi = {
  paths: {
    "/api/v1/insights": {
      get: {
        operationId: "readInsights",
        parameters: Object.entries(z.toJSONSchema(insightsQuerySchema).properties ?? {}).map(
          ([name, schema]) => ({ name, in: "query", required: name === "company", schema }),
        ),
        responses: Object.fromEntries(
          [200, 400, 403, 404, 405, 500, 503].map((status) => [
            status,
            {
              description:
                status === 200
                  ? "Fixed rules on read; no AI and nothing is saved (D839)."
                  : "Redacted error.",
              content: {
                "application/json": {
                  schema: {
                    $ref: `#/components/schemas/${status === 200 ? "Insights" : "ErrorResponse"}`,
                  },
                },
              },
            },
          ]),
        ),
      },
    },
  },
  schemas: { Insights: z.toJSONSchema(insightsSchema, { target: "draft-2020-12" }) },
};
