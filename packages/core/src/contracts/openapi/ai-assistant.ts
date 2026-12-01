import { z } from "zod";
import { aiDraftResultSchema, aiExplainResultSchema, aiRequestSchema } from "../ai-assistant.ts";

const components = {
  AiRequest: aiRequestSchema,
  AiDraftResult: aiDraftResultSchema,
  AiExplainResult: aiExplainResultSchema,
};
export const aiOpenApi = {
  schemas: Object.fromEntries(
    Object.entries(components).map(([name, schema]) => [name, z.toJSONSchema(schema)]),
  ),
  paths: Object.fromEntries(
    [
      ["draft", "AiDraftResult"],
      ["explain", "AiExplainResult"],
    ].map(([action, output]) => [
      `/api/v1/ai/${action}`,
      {
        post: {
          operationId: `ai-${action}`,
          requestBody: {
            required: true,
            content: { "application/json": { schema: { $ref: "#/components/schemas/AiRequest" } } },
          },
          responses: Object.fromEntries(
            [200, 400, 403, 404, 405, 409, 415, 500, 502, 503, 504].map((status) => [
              String(status),
              {
                description:
                  status === 200
                    ? "Candidate or explanation only; never saved or posted."
                    : "Redacted AI error.",
                content: {
                  "application/json": {
                    schema: {
                      $ref: `#/components/schemas/${status === 200 ? output : "ErrorResponse"}`,
                    },
                  },
                },
              },
            ]),
          ),
        },
      },
    ]),
  ),
};
