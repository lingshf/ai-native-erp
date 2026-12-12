import { z } from "zod";
import { governmentGrantFieldIssues } from "./government-grant.ts";

// FAMA-52 (D1173 ④): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. The keys are
// exactly the four inputs as typed; page state (focus, the sample loaded, field errors, the
// result) never travels.
const text = z.string().max(20);

/** C, R, n and G as text, then the page's own field rules, `grant_exceeds` included. */
export const governmentGrantInputSchema = z
  .strictObject({ cost: text, residual: text, life: text, grant: text })
  .superRefine((input, context) => {
    for (const { path, code } of governmentGrantFieldIssues(input))
      context.addIssue({ code: "custom", path: [...path], message: code });
  });
