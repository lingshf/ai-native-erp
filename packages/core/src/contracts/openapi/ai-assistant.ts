import { z } from "zod";
import {
  aiDraftResultSchema,
  aiExplainResultSchema,
  aiRequestSchema,
  aiStatusSchema,
} from "../ai-assistant.ts";
import { aiIntentResultSchema } from "../ai-intent.ts";

const components = {
  AiRequest: aiRequestSchema,
  AiDraftResult: aiDraftResultSchema,
  AiExplainResult: aiExplainResultSchema,
  AiStatus: aiStatusSchema,
  AiIntentResult: aiIntentResultSchema,
};
const json = (name: string) => ({
  "application/json": { schema: { $ref: `#/components/schemas/${name}` } },
});
const statusPath = {
  "/api/v1/ai/status": {
    get: {
      operationId: "ai-status",
      responses: Object.fromEntries(
        [200, 400, 403, 405, 500].map((status) => [
          String(status),
          status === 200
            ? { description: "Configured AI provider; no AI call.", content: json("AiStatus") }
            : { description: "Redacted error.", content: json("ErrorResponse") },
        ]),
      ),
    },
  },
};
export const aiOpenApi = {
  schemas: Object.fromEntries(
    Object.entries(components).map(([name, schema]) => [name, z.toJSONSchema(schema)]),
  ),
  paths: Object.fromEntries([
    ...[
      ["draft", "AiDraftResult"],
      ["explain", "AiExplainResult"],
      ["intent", "AiIntentResult"],
    ].map(([action, output]) => [
      `/api/v1/ai/${action}`,
      {
        post: {
          operationId: `ai-${action}`,
          requestBody: { required: true, content: json("AiRequest") },
          responses: Object.fromEntries(
            [200, 400, 403, 404, 405, 409, 415, 500, 502, 503, 504].map((status) => [
              String(status),
              {
                description:
                  status === 200
                    ? "Candidate or explanation only; never saved or posted."
                    : "Redacted AI error.",
                content: json(status === 200 ? String(output) : "ErrorResponse"),
              },
            ]),
          ),
        },
      },
    ]),
    ...Object.entries(statusPath),
  ]),
};
