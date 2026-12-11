import { z } from "zod";
import { intangibleAssetFieldIssues } from "./intangible-asset.ts";

// FAMA-43 (D1129 ④): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. There is no name
// field: the project's name stays on the page.
const text = z.string().max(20);
/** Exactly these keys, each by `intangibleAssetFieldIssues`; an unticked test is `null`. */
export const intangibleAssetInputSchema = z
  .strictObject({
    research: text,
    developmentExpensed: text,
    developmentCapitalised: text,
    lifeYears: text,
    startMonth: text,
    impairment: z.strictObject({ year: text, recoverable: text }).nullable(),
  })
  .superRefine((input, context) => {
    for (const { field, code } of intangibleAssetFieldIssues(input))
      context.addIssue({ code: "custom", path: [field], message: code });
  });
