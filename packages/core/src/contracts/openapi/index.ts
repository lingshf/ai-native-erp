import { z } from "zod";
import {
  legacyContextSchema,
  legacyTrialSchema,
  legacyLedgerSchema,
  legacyTrialQuerySchema,
  legacyLedgerQuerySchema,
} from "../legacy.ts";
import { migrationStatusSchema } from "../migration.ts";
import { errorSchema, healthSchema } from "../shell.ts";
import { aiOpenApi } from "./ai-assistant.ts";
import { businessEventsOpenApi } from "./business-events.ts";
import { demoTextbookOpenApi } from "./demo-textbook.ts";
import { dimensionsOpenApi } from "./dimensions.ts";
import { fxRevaluationOpenApi } from "./fx-revaluation.ts";
import { fxOpenApi } from "./fx.ts";
import { inventoryCountsOpenApi } from "./inventory-counts.ts";
import { inventoryOpenApi } from "./inventory.ts";
import { journalsOpenApi } from "./journals.ts";
import { managementAccountingOpenApi } from "./management-accounting.ts";
import { insightsOpenApi } from "./insights.ts";
import { masterDataOpenApi } from "./master-data.ts";
import { periodCloseOpenApi } from "./period-close.ts";
import { reportsOpenApi } from "./reports.ts";
import { taxSettlementOpenApi } from "./tax-settlement.ts";
import { tradeDocumentsOpenApi } from "./trade-documents.ts";
import { tradeMasterOpenApi } from "./trade-master.ts";
import { tradeQuotesOpenApi } from "./trade-quotes.ts";
import { tradeReportingOpenApi } from "./trade-reporting.ts";

export {
  aiOpenApi,
  businessEventsOpenApi,
  dimensionsOpenApi,
  fxRevaluationOpenApi,
  fxOpenApi,
  inventoryOpenApi,
  inventoryCountsOpenApi,
  journalsOpenApi,
  managementAccountingOpenApi,
  insightsOpenApi,
  masterDataOpenApi,
  periodCloseOpenApi,
  reportsOpenApi,
  taxSettlementOpenApi,
  tradeDocumentsOpenApi,
  tradeMasterOpenApi,
  tradeQuotesOpenApi,
  tradeReportingOpenApi,
};
export { tradeOpenApiParts } from "./trade-parts.ts";

const response = (description: string, schema: string) => ({
  description,
  content: { "application/json": { schema: { $ref: `#/components/schemas/${schema}` } } },
});

function legacyOperation(
  operationId: string,
  schema: string,
  query?: typeof legacyTrialQuerySchema | typeof legacyLedgerQuerySchema,
) {
  const querySchema = query ? z.toJSONSchema(query, { target: "draft-2020-12" }) : undefined;
  return {
    get: {
      operationId,
      parameters: Object.entries(querySchema?.properties ?? {}).map(([name, value]) => ({
        name,
        in: "query",
        required: querySchema?.required?.includes(name) ?? false,
        schema: value,
      })),
      responses: {
        "200": response(
          "Explicit verified read-only snapshot; not a live business ledger.",
          schema,
        ),
        ...Object.fromEntries(
          [400, 403, 404, 405, 409, 415, 500, 503].map((status) => [
            String(status),
            response("Explicit redacted snapshot query error.", "ErrorResponse"),
          ]),
        ),
      },
    },
  };
}

export const openApiDocument = {
  openapi: "3.1.0",
  info: { title: "AI Native ERP Local runtime contract", version: "1" },
  paths: {
    "/api/v1/migration": legacyOperation("getMigrationStatus", "MigrationStatusResponse"),
    ...tradeMasterOpenApi.paths,
    ...tradeDocumentsOpenApi.paths,
    ...tradeQuotesOpenApi.paths,
    ...inventoryOpenApi.paths,
    ...inventoryCountsOpenApi.paths,
    ...fxOpenApi.paths,
    ...fxRevaluationOpenApi.paths,
    ...taxSettlementOpenApi.paths,
    ...tradeReportingOpenApi.paths,
    ...aiOpenApi.paths,
    ...reportsOpenApi.paths,
    ...managementAccountingOpenApi.paths,
    ...insightsOpenApi.paths,
    ...periodCloseOpenApi.paths,
    ...dimensionsOpenApi.paths,
    ...journalsOpenApi.paths,
    ...businessEventsOpenApi.paths,
    ...masterDataOpenApi.paths,
    ...demoTextbookOpenApi.paths,
    "/api/v1/legacy/context": legacyOperation("getLegacyContext", "LegacyContextResponse"),
    "/api/v1/legacy/trial": legacyOperation(
      "getLegacyTrial",
      "LegacyTrialResponse",
      legacyTrialQuerySchema,
    ),
    "/api/v1/legacy/ledger": legacyOperation(
      "getLegacyLedger",
      "LegacyLedgerResponse",
      legacyLedgerQuerySchema,
    ),
    "/api/v1/health": {
      get: {
        operationId: "getRuntimeHealth",
        responses: {
          "200": response("Local runtime; no ledger is opened by this endpoint.", "HealthResponse"),
          ...Object.fromEntries(
            [400, 404, 405, 415, 500, 503].map((status) => [
              String(status),
              response("Explicit runtime error.", "ErrorResponse"),
            ]),
          ),
        },
      },
    },
  },
  components: {
    schemas: {
      MigrationStatusResponse: z.toJSONSchema(migrationStatusSchema, { target: "draft-2020-12" }),
      ...tradeMasterOpenApi.schemas,
      ...tradeDocumentsOpenApi.schemas,
      ...tradeQuotesOpenApi.schemas,
      ...inventoryOpenApi.schemas,
      ...inventoryCountsOpenApi.schemas,
      ...fxOpenApi.schemas,
      ...fxRevaluationOpenApi.schemas,
      ...taxSettlementOpenApi.schemas,
      ...tradeReportingOpenApi.schemas,
      ...aiOpenApi.schemas,
      ...reportsOpenApi.schemas,
      ...managementAccountingOpenApi.schemas,
      ...insightsOpenApi.schemas,
      ...periodCloseOpenApi.schemas,
      ...dimensionsOpenApi.schemas,
      ...journalsOpenApi.schemas,
      ...businessEventsOpenApi.schemas,
      ...masterDataOpenApi.schemas,
      ...demoTextbookOpenApi.schemas,
      HealthResponse: z.toJSONSchema(healthSchema, { target: "draft-2020-12" }),
      ErrorResponse: z.toJSONSchema(errorSchema, { target: "draft-2020-12" }),
      LegacyContextResponse: z.toJSONSchema(legacyContextSchema, { target: "draft-2020-12" }),
      LegacyTrialResponse: z.toJSONSchema(legacyTrialSchema, { target: "draft-2020-12" }),
      LegacyLedgerResponse: z.toJSONSchema(legacyLedgerSchema, { target: "draft-2020-12" }),
    },
  },
};

function stable(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stable);
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([key, item]) => [key, stable(item)]),
    );
  }
  return value;
}

export function verifyOpenApi(document: unknown): void {
  if (JSON.stringify(stable(document)) !== JSON.stringify(stable(openApiDocument))) {
    throw new Error("OpenAPI artifact differs from its single-source runtime contracts.");
  }
}
