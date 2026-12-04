import { z } from "zod";
import {
  fxRevaluationCancelConfirmSchema,
  fxRevaluationCancelInputSchema,
  fxRevaluationCancelPreviewSchema,
  fxRevaluationCancelReceiptSchema,
  fxRevaluationConfirmSchema,
  fxRevaluationInputSchema,
  fxRevaluationLinePageSchema,
  fxRevaluationLinesQuerySchema,
  fxRevaluationPreviewInputSchema,
  fxRevaluationPreviewSchema,
  fxRevaluationReceiptSchema,
  fxRevaluationRunIdSchema,
  fxRevaluationRunPageSchema,
  fxRevaluationRunsQuerySchema,
} from "../fx-revaluation.ts";
import { companyCodeSchema } from "../master-data.ts";
import { tradeOpenApiParts } from "./trade-parts.ts";

const { ref, errors, query, pathParam } = tradeOpenApiParts;
const runId = fxRevaluationRunIdSchema;
const base = "/api/v1/companies/{company}/fx-revaluations";
const company = [pathParam("company", companyCodeSchema)];
const run = [...company, pathParam("run", runId)];
const ok = (description: string, schema: string) => ({ description, ...ref(schema) });
const read = (operationId: string, parameters: unknown[], response: ReturnType<typeof ok>) => ({
  get: {
    operationId,
    parameters,
    responses: { 200: response, ...errors([400, 403, 404, 405, 500, 503]) },
  },
});
const write = (
  operationId: string,
  parameters: unknown[],
  input: string,
  responses: Record<number, ReturnType<typeof ok>>,
) => ({
  post: {
    operationId,
    parameters,
    requestBody: { required: true, ...ref(input) },
    responses: { ...responses, ...errors([400, 403, 404, 405, 409, 415, 500, 503]) },
  },
});
const receiptResponses = (schema: string) => ({
  200: ok("Empty plan: nothing recorded (runId null).", schema),
  201: ok("Recorded run with its journals.", schema),
});

export const fxRevaluationOpenApi = {
  paths: {
    [`${base}/preview`]: write("previewFxRevaluation", company, "FxRevaluationPreviewInput", {
      200: ok(
        "Summary, 100 objects after the cursor (first page without one) and the fingerprint, also when empty.",
        "FxRevaluationPreview",
      ),
    }),
    [base]: {
      ...read(
        "listFxRevaluations",
        [...company, ...query(fxRevaluationRunsQuerySchema)],
        ok("Runs newest first, cancel runs included.", "FxRevaluationRunPage"),
      ),
      ...write(
        "confirmFxRevaluation",
        company,
        "FxRevaluationConfirm",
        receiptResponses("FxRevaluationReceipt"),
      ),
    },
    [`${base}/{run}/lines`]: read(
      "listFxRevaluationLines",
      [...run, ...query(fxRevaluationLinesQuerySchema)],
      ok("Object lines of one run by object id.", "FxRevaluationLinePage"),
    ),
    [`${base}/{run}/cancel/preview`]: write(
      "previewFxRevaluationCancel",
      run,
      "FxRevaluationCancelInput",
      {
        200: ok("Reversal summary and fingerprint.", "FxRevaluationCancelPreview"),
      },
    ),
    [`${base}/{run}/cancel`]: write("cancelFxRevaluation", run, "FxRevaluationCancelConfirm", {
      201: ok("Recorded cancel run.", "FxRevaluationCancelReceipt"),
    }),
  },
  schemas: {
    FxRevaluationInput: z.toJSONSchema(fxRevaluationInputSchema),
    FxRevaluationPreviewInput: z.toJSONSchema(fxRevaluationPreviewInputSchema),
    FxRevaluationConfirm: z.toJSONSchema(fxRevaluationConfirmSchema),
    FxRevaluationPreview: z.toJSONSchema(fxRevaluationPreviewSchema),
    FxRevaluationReceipt: z.toJSONSchema(fxRevaluationReceiptSchema),
    FxRevaluationRunPage: z.toJSONSchema(fxRevaluationRunPageSchema),
    FxRevaluationLinePage: z.toJSONSchema(fxRevaluationLinePageSchema),
    FxRevaluationCancelInput: z.toJSONSchema(fxRevaluationCancelInputSchema),
    FxRevaluationCancelConfirm: z.toJSONSchema(fxRevaluationCancelConfirmSchema),
    FxRevaluationCancelPreview: z.toJSONSchema(fxRevaluationCancelPreviewSchema),
    FxRevaluationCancelReceipt: z.toJSONSchema(fxRevaluationCancelReceiptSchema),
  },
};
