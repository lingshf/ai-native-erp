import { z } from "zod";
import { periodSchema } from "../master-data.ts";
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
};
export const periodCloseOpenApi = {
  schemas: Object.fromEntries(
    Object.entries(components).map(([name, schema]) => [name, z.toJSONSchema(schema)]),
  ),
  paths: Object.fromEntries(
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
          responses: Object.fromEntries(
            [200, 400, 403, 404, 405, 409, 415, 500, 503].map((status) => [
              String(status),
              {
                description:
                  status === 200 ? "Explicit period close result." : "Redacted period close error.",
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
