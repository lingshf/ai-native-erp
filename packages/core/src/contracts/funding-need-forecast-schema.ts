import { z } from "zod";
import {
  type FundingNeedForecastField,
  fundingNeedForecastFieldIssues,
  fundingNeedForecastFields,
} from "./funding-need-forecast-fields.ts";

// FAMA-70 (D1278 ②): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. A strict object
// of exactly the seven text keys; the page's own field rules then run on them, so the schema
// accepts exactly what the page does. The whole-set rule is not the schema's: a request that
// breaks it is answered 200 with `invalid`.
const shape = Object.fromEntries(fundingNeedForecastFields.map((field) => [field, z.string()]));

/** The seven inputs as text, then the page's own field rules. */
export const fundingNeedForecastInputSchema = z
  .strictObject(shape as Record<FundingNeedForecastField, z.ZodString>)
  .superRefine((input, context) => {
    for (const { field, code } of fundingNeedForecastFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [field], message: code });
    }
  });
