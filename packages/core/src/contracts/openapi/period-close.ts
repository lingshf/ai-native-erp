import { z } from "zod";
import { periodSchema } from "../master-data.ts";
import { closeChecklistQuerySchema, closeChecklistSchema } from "../close-checklist.ts";
import {
  closeConfirmSchema,
  closePreviewRequestSchema,
  closePreviewSchema,
  closeResultSchema,
  openNextSchema,
} from "../period-close.ts";

const month = periodSchema.shape.month;
const components = {
  ClosePreviewRequest: closePreviewRequestSchema,
  CloseConfirm: closeConfirmSchema,
  OpenNext: openNextSchema,
  ClosePreview: closePreviewSchema,
  CloseResult: closeResultSchema,
  NextPeriod: periodSchema,
  CloseChecklist: closeChecklistSchema,
};
function responses(statuses: number[], output: string, success: string, failure: string) {
  return Object.fromEntries(
    statuses.map((status) => [
      String(status),
      {
        description: status === 200 ? success : failure,
        content: {
          "application/json": {
            schema: {
              $ref: `#/components/schemas/${status === 200 ? output : "ErrorResponse"}`,
            },
          },
        },
      },
    ]),
  );
}
const commandPaths = Object.fromEntries(
  [
    ["close-preview", "ClosePreviewRequest", "ClosePreview"],
    ["close", "CloseConfirm", "CloseResult"],
    ["open-next", "OpenNext", "NextPeriod"],
  ].map(([path, input, output]) => [
    `/api/v1/periods/{id}/${path}`,
    {
      post: {
        operationId: `period-${path}`,
        parameters: [{ name: "id", in: "path", required: true, schema: z.toJSONSchema(month) }],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: `#/components/schemas/${input}` } } },
        },
        responses: responses(
          [200, 400, 403, 404, 405, 409, 415, 500, 503],
          output,
          "Explicit period close result.",
          "Redacted period close error.",
        ),
      },
    },
  ]),
);
/** AI-09 (D867): the close checklist; fixed rules on read, no AI, nothing saved. */
const checklistPath = {
  "/api/v1/periods/close-checklist": {
    get: {
      operationId: "period-close-checklist",
      parameters: Object.entries(z.toJSONSchema(closeChecklistQuerySchema).properties ?? {}).map(
        ([name, schema]) => ({ name, in: "query", required: true, schema }),
      ),
      responses: responses(
        [200, 400, 403, 404, 405, 500, 503],
        "CloseChecklist",
        "The close blockers in fixed order, each with its link (D867).",
        "Redacted error.",
      ),
    },
  },
};
export const periodCloseOpenApi = {
  schemas: Object.fromEntries(
    Object.entries(components).map(([name, schema]) => [name, z.toJSONSchema(schema)]),
  ),
  paths: { ...commandPaths, ...checklistPath },
};
