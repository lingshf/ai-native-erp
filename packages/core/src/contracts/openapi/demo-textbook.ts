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
      get: operation("listTextbookSamples", 200, "TextbookCatalogue", "Teaching samples; no read."),
      post: {
        ...operation(
          "generateTextbookCompany",
          201,
          "TextbookGenerated",
          "A new sandbox company TBnn with every sample posted; existing companies unchanged.",
        ),
        requestBody: { required: true, content: json("TextbookGenerate") },
      },
    },
  },
};
