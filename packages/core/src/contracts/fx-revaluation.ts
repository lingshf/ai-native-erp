import { z } from "zod";
import { companyCodeSchema } from "./master-data.ts";
import { tradeContractParts, tradeOpenApiParts } from "./trade-documents.ts";

const { day, minor, fingerprint } = tradeContractParts;
const { ref, errors, query, pathParam } = tradeOpenApiParts;

// FX-07 (fx design §7; D793, D796): revaluation preview, confirm, history, lines and cancel.
const scope = z.enum(["items", "cash", "gl"]);
const signed = z.number().int().min(-Number.MAX_SAFE_INTEGER).max(Number.MAX_SAFE_INTEGER);
const count = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
const runId = z.string().regex(/^[0-9A-Za-z_-]{1,64}$/u);
const objectId = z.string().regex(/^[!-~]{1,100}$/u);
const runsLimit = z.string().regex(/^(?:[1-9]\d?|100)$/u);
const linesLimit = z.string().regex(/^(?:[1-9]\d?|[1-4]\d{2}|500)$/u);

export const fxRevaluationRunIdSchema = runId;
export const fxRevaluationInputSchema = z.strictObject({ scope, revaluationDate: day });
export const fxRevaluationConfirmSchema = fxRevaluationInputSchema.extend({ fingerprint });
export const fxRevaluationCancelInputSchema = z.strictObject({ accountingDate: day });
export const fxRevaluationCancelConfirmSchema = fxRevaluationCancelInputSchema.extend({
  fingerprint,
});
export const fxRevaluationRunsQuerySchema = z.strictObject({
  scope: scope.optional(),
  limit: runsLimit.optional(),
  cursor: runId.optional(),
});
export const fxRevaluationLinesQuerySchema = z.strictObject({
  limit: linesLimit.optional(),
  cursor: objectId.optional(),
});

export const fxRevaluationLineSchema = z.strictObject({
  objectKind: z.enum(["item", "account"]),
  objectId,
  currency: z.string().regex(/^[A-Z]{3}$/u),
  balanceTxnMinor: signed,
  validFrom: day,
  version: count,
  rateE8: count,
  factor: count,
  targetAccMinor: signed,
  beforeAccMinor: signed,
  deltaAccMinor: signed,
});
const closingRate = z.strictObject({
  currency: z.string().regex(/^[A-Z]{3}$/u),
  validFrom: day,
  version: count,
  rate: z.string(),
  factor: count,
});
const journalSizes = z.array(z.strictObject({ lines: count }));
const runSummary = z.strictObject({
  objectCount: count,
  gainMinor: minor,
  lossMinor: minor,
  journals: journalSizes,
  rates: z.array(closingRate),
  settingsRevision: count,
});
const cancelSummary = z.strictObject({
  cancels: runId,
  unrealizedCount: count,
  journals: journalSizes,
});
export const fxRevaluationPreviewSchema = z.strictObject({
  empty: z.boolean(),
  summary: runSummary,
  objects: z.array(fxRevaluationLineSchema).max(100),
  objectCount: count,
  fingerprint,
});
const receipt = {
  runId: runId.nullable(),
  boundarySequence: count.nullable(),
  journalIds: z.array(z.string()),
};
export const fxRevaluationReceiptSchema = z.strictObject({ ...receipt, summary: runSummary });
export const fxRevaluationCancelPreviewSchema = z.strictObject({
  summary: cancelSummary,
  fingerprint,
});
export const fxRevaluationCancelReceiptSchema = z.strictObject({
  ...receipt,
  summary: cancelSummary,
});
export const fxRevaluationRunSchema = z.strictObject({
  runId,
  scope,
  revaluationDate: day,
  accountingDate: day,
  boundarySequence: count,
  cancels: runId.nullable(),
  settingsRevision: count,
  recordedAt: z.string().min(1).max(40),
  cancelledBy: runId.nullable(),
  journalIds: z.array(z.string()),
});
export const fxRevaluationRunPageSchema = z.strictObject({
  items: z.array(fxRevaluationRunSchema).max(100),
  nextCursor: runId.nullable(),
});
export const fxRevaluationLinePageSchema = z.strictObject({
  items: z.array(fxRevaluationLineSchema).max(500),
  nextCursor: objectId.nullable(),
});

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
    [`${base}/preview`]: write("previewFxRevaluation", company, "FxRevaluationInput", {
      200: ok(
        "Summary, first 100 objects and the fingerprint, also when empty.",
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
