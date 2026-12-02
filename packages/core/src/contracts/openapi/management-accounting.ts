import { z } from "zod";
import {
  cvpActualsRequestSchema,
  cvpActualsResultSchema,
  cvpInputsSchema,
  cvpResultSchema,
} from "../management-accounting.ts";
import {
  budgetActualSchema,
  budgetRequestSchema,
  budgetSaveRequestSchema,
  budgetViewSchema,
} from "../budgets.ts";

const components = {
  CvpRequest: cvpInputsSchema,
  CvpResult: cvpResultSchema,
  CvpActualsRequest: cvpActualsRequestSchema,
  CvpActualsResult: cvpActualsResultSchema,
  BudgetSaveRequest: budgetSaveRequestSchema,
  BudgetView: budgetViewSchema,
  BudgetActual: budgetActualSchema,
};
const json = (name: string) => ({
  "application/json": { schema: { $ref: `#/components/schemas/${name}` } },
});
const operation = (operationId: string, request: string, result: string, statuses: number[]) => ({
  post: {
    operationId,
    requestBody: { required: true, content: json(request) },
    responses: Object.fromEntries(
      statuses.map((status) => [
        String(status),
        status === 200
          ? { description: "Read-only figures; nothing is saved (D844).", content: json(result) }
          : { description: "Redacted error.", content: json("ErrorResponse") },
      ]),
    ),
  },
});

const errors = (statuses: number[]) =>
  statuses.map((status) => [
    String(status),
    { description: "Redacted error.", content: json("ErrorResponse") },
  ]);
const monthQuery = Object.keys(budgetRequestSchema.shape).map((name) => ({
  name,
  in: "query",
  required: true,
  schema: { type: "string" },
}));
const read = (operationId: string, result: string, description: string) => ({
  operationId,
  parameters: monthQuery,
  responses: Object.fromEntries([
    ["200", { description, content: json(result) }],
    ...errors([400, 403, 404, 405, 500, 503]),
  ]),
});

/**
 * FAMA-03 (D844): cost-volume-profit and its month actuals, both read-only. FAMA-08 (D861): the
 * month's budget (GET, and PUT replacing it under its revision) and budget vs actual (read-only).
 */
export const managementAccountingOpenApi = {
  schemas: Object.fromEntries(
    Object.entries(components).map(([name, schema]) => [
      name,
      z.toJSONSchema(schema, { target: "draft-2020-12" }),
    ]),
  ),
  paths: {
    "/api/v1/ma/cvp": operation("ma-cvp", "CvpRequest", "CvpResult", [200, 400, 403, 405, 415]),
    "/api/v1/ma/cvp/actuals": operation(
      "ma-cvp-actuals",
      "CvpActualsRequest",
      "CvpActualsResult",
      [200, 400, 403, 404, 405, 415, 500, 503],
    ),
    "/api/v1/ma/budgets": {
      get: read("ma-budget", "BudgetView", "The month's budget; revision 0 when none."),
      put: {
        operationId: "ma-budget-save",
        requestBody: { required: true, content: json("BudgetSaveRequest") },
        responses: Object.fromEntries([
          ["200", { description: "The saved month, re-read.", content: json("BudgetView") }],
          ...errors([400, 403, 404, 405, 409, 415, 500, 503]),
        ]),
      },
    },
    "/api/v1/ma/budget-actual": {
      get: read("ma-budget-actual", "BudgetActual", "Read-only budget against actual."),
    },
  },
};
