import { z } from "zod";
import {
  textbookCatalogueSchema,
  textbookGenerateSchema,
  textbookGeneratedSchema,
} from "../demo-textbook.ts";

const schemas = {
  TextbookCatalogue: textbookCatalogueSchema,
  TextbookGenerate: textbookGenerateSchema,
  TextbookGenerated: textbookGeneratedSchema,
};
const json = (name: string) => ({
  "application/json": { schema: { $ref: `#/components/schemas/${name}` } },
});
const operation = (id: string, status: number, result: string, description: string) => ({
  operationId: id,
  responses: {
    [status]: { description, content: json(result) },
    ...Object.fromEntries(
      [400, 403, 405, 409, 415, 500, 503].map((code) => [
        code,
        { description: "Explicit safe error.", content: json("ErrorResponse") },
      ]),
    ),
  },
});

/** FAMA-02b (D842): the teaching-sample catalogue and generator. */
export const demoTextbookOpenApi = {
  schemas: Object.fromEntries(
    Object.entries(schemas).map(([name, schema]) => [name, z.toJSONSchema(schema)]),
  ),
  paths: {
    "/api/v1/demo/textbook": {
      get: operation(
        "listTextbookSamples",
        200,
        "TextbookCatalogue",
        "All seven teaching samples and the sandbox companies hosting them.",
      ),
      post: {
        ...operation(
          "generateTextbookCompany",
          201,
          "TextbookGenerated",
          "Three new sandbox companies (FA-1, FA-2, MA-3 hosts); existing companies unchanged. On a partial failure the error params name incompleteCompany and completedCompanies.",
        ),
        requestBody: { required: true, content: json("TextbookGenerate") },
      },
    },
  },
};
