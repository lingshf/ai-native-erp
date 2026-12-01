import { z } from "zod";
import {
  taxCancelCommandSchema,
  taxCancelConfirmSchema,
  taxCancelPreviewSchema,
  taxCompanyQuerySchema,
  taxConfirmResultSchema,
  taxEventIdSchema,
  taxEventPageSchema,
  taxEventsQuerySchema,
  taxPaymentCommandSchema,
  taxPaymentConfirmSchema,
  taxPaymentPreviewSchema,
  taxPositionSchema,
  taxReconciliationSchema,
  taxSettingsCommandSchema,
  taxSettingsResponseSchema,
  taxSettlementSettingsSchema,
  taxStatementCommandSchema,
  taxStatementConfirmSchema,
  taxStatementPreviewSchema,
} from "../tax-settlement.ts";
import { tradeOpenApiParts } from "./trade-parts.ts";

const { ref, errors, query, pathParam } = tradeOpenApiParts;
const readErrors = errors([400, 403, 404, 405, 500, 503]);
const writeErrors = errors([400, 403, 404, 405, 409, 415, 500, 503]);
const companyQuery = query(taxCompanyQuerySchema);
const eventParameter = [pathParam("id", taxEventIdSchema)];

function read(operationId: string, description: string, schema: string, parameters = companyQuery) {
  return {
    get: {
      operationId,
      parameters,
      responses: { 200: { description, ...ref(schema) }, ...readErrors },
    },
  };
}
function write(
  operationId: string,
  body: string,
  /** Confirms answer 201 when they record an event and 200 when nothing changed. */
  statuses: readonly (200 | 201)[],
  schema: string,
  parameters: readonly unknown[] = [],
) {
  return {
    post: {
      operationId,
      parameters,
      requestBody: { required: true, ...ref(body) },
      responses: {
        ...Object.fromEntries(
          statuses.map((status) => [status, { description: operationId, ...ref(schema) }]),
        ),
        ...writeErrors,
      },
    },
  };
}

const confirm = (operationId: string, body: string, parameters?: readonly unknown[]) =>
  write(operationId, body, [200, 201], "TaxConfirmResult", parameters);

const base = "/api/v1/tax-settlements";
export const taxSettlementOpenApi = {
  paths: {
    [`${base}/settings`]: {
      ...read("getTaxSettlementSettings", "The current settings, or null.", "TaxSettingsResponse"),
      ...write("saveTaxSettlementSettings", "TaxSettingsCommand", [200], "TaxSettlementSettings"),
    },
    [`${base}/position`]: read(
      "getTaxPosition",
      "Payable and carry-forward credits.",
      "TaxPosition",
    ),
    [`${base}/preview`]: write(
      "previewTaxStatement",
      "TaxStatementCommand",
      [200],
      "TaxStatementPreview",
    ),
    [`${base}/confirm`]: confirm("confirmTaxStatement", "TaxStatementConfirm"),
    [`${base}/payments/preview`]: write(
      "previewTaxPayment",
      "TaxPaymentCommand",
      [200],
      "TaxPaymentPreview",
    ),
    [`${base}/payments/confirm`]: confirm("confirmTaxPayment", "TaxPaymentConfirm"),
    [`${base}/events/{id}/cancel/preview`]: write(
      "previewTaxCancel",
      "TaxCancelCommand",
      [200],
      "TaxCancelPreview",
      eventParameter,
    ),
    [`${base}/events/{id}/cancel/confirm`]: confirm(
      "confirmTaxCancel",
      "TaxCancelConfirm",
      eventParameter,
    ),
    [`${base}/events`]: read(
      "listTaxEvents",
      "Position events newest first, 100 per page.",
      "TaxEventPage",
      query(taxEventsQuerySchema),
    ),
    [`${base}/reconciliation`]: read(
      "getTaxReconciliation",
      "Ledger balances against the settlements and position (§6).",
      "TaxReconciliation",
    ),
  },
  schemas: {
    TaxSettingsCommand: z.toJSONSchema(taxSettingsCommandSchema),
    TaxSettlementSettings: z.toJSONSchema(taxSettlementSettingsSchema),
    TaxSettingsResponse: z.toJSONSchema(taxSettingsResponseSchema),
    TaxPosition: z.toJSONSchema(taxPositionSchema),
    TaxStatementCommand: z.toJSONSchema(taxStatementCommandSchema),
    TaxStatementConfirm: z.toJSONSchema(taxStatementConfirmSchema),
    TaxStatementPreview: z.toJSONSchema(taxStatementPreviewSchema),
    TaxPaymentCommand: z.toJSONSchema(taxPaymentCommandSchema),
    TaxPaymentConfirm: z.toJSONSchema(taxPaymentConfirmSchema),
    TaxPaymentPreview: z.toJSONSchema(taxPaymentPreviewSchema),
    TaxCancelCommand: z.toJSONSchema(taxCancelCommandSchema),
    TaxCancelConfirm: z.toJSONSchema(taxCancelConfirmSchema),
    TaxCancelPreview: z.toJSONSchema(taxCancelPreviewSchema),
    TaxConfirmResult: z.toJSONSchema(taxConfirmResultSchema),
    TaxEventPage: z.toJSONSchema(taxEventPageSchema),
    TaxReconciliation: z.toJSONSchema(taxReconciliationSchema),
  },
};
