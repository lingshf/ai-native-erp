import { z } from "zod";
import {
  cvpActualsRequestSchema,
  cvpActualsResultSchema,
  cvpInputsSchema,
  cvpResultSchema,
} from "../management-accounting.ts";

const components = {
  CvpRequest: cvpInputsSchema,
  CvpResult: cvpResultSchema,
  CvpActualsRequest: cvpActualsRequestSchema,
  CvpActualsResult: cvpActualsResultSchema,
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

/** FAMA-03 (D844): cost-volume-profit and its month actuals, both read-only. */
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
  },
};
