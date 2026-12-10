import { z } from "zod";
import {
  MAX_OBLIGATIONS,
  revenueMethods,
  revenueRecognitionFieldIssues,
} from "./revenue-recognition.ts";

// FAMA-41 (D1103): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. There is no name
// field: an obligation's name stays on the page.
const text = z.string().max(40);
const obligation = z.strictObject({
  ssp: text,
  method: z.enum(revenueMethods),
  satisfied: z.boolean(),
  progress: text,
});
/** Exactly these keys, each by `revenueRecognitionFieldIssues`. */
export const revenueRecognitionInputSchema = z
  .strictObject({
    transactionPrice: text,
    obligations: z.array(obligation).max(MAX_OBLIGATIONS + 1),
    received: text,
  })
  .superRefine((input, context) => {
    for (const { path, code } of revenueRecognitionFieldIssues(input))
      context.addIssue({ code: "custom", path: [...path], message: code });
  });
