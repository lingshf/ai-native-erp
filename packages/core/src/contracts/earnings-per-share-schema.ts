import { z } from "zod";
import {
  earningsPerShareFieldIssues,
  MAX_CONVERTIBLES,
  MAX_OPTIONS,
  MAX_SHARE_CHANGES,
} from "./earnings-per-share.ts";

// FAMA-46 (D1135 ④): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. Rows have no name
// field, and no UI state (focus, expansion, the sample loaded, field errors) is part of it.
const text = z.string().max(20);
const change = z.strictObject({ month: z.number(), shares: text });
const option = z.strictObject({ count: text, exercisePrice: text, averagePrice: text });
const convertible = z.strictObject({ interest: text, taxRate: text, shares: text });
/** Exactly these keys, at most 4 changes, 2 options and 2 bonds, then the field rules. */
export const earningsPerShareInputSchema = z
  .strictObject({
    profit: text,
    preferredDividends: text,
    openingShares: text,
    changes: z.array(change).max(MAX_SHARE_CHANGES),
    options: z.array(option).max(MAX_OPTIONS),
    convertibles: z.array(convertible).max(MAX_CONVERTIBLES),
  })
  .superRefine((input, context) => {
    for (const { path, code } of earningsPerShareFieldIssues(input))
      context.addIssue({ code: "custom", path: [...path], message: code });
  });
