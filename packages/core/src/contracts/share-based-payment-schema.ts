import { z } from "zod";
import { MAX_VESTING_YEARS, shareBasedPaymentFieldIssues } from "./share-based-payment-fields.ts";

// FAMA-58 (D1217): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. The keys are
// exactly the nine inputs as decimal text, `left` with n entries and `expected` with n − 1; the
// page's own field rules (the 20-character limit and the five cross-field rules included) then
// run on them, so the schema accepts exactly the text the page accepts. An invalid n makes the
// request itself invalid: the page never sends one.
const text = z.string();
const rows = z.array(text).max(MAX_VESTING_YEARS);

/** The nine inputs as text, the year rows sized by n, then the page's own field rules. */
export const shareBasedPaymentInputSchema = z
  .strictObject({
    fairValue: text,
    optionsPerPerson: text,
    grantees: text,
    vestingYears: text,
    left: rows,
    expected: rows,
    exercisePrice: text,
    parValue: text,
    exercisedPersons: text,
  })
  .superRefine((input, context) => {
    const issues = shareBasedPaymentFieldIssues(input);
    for (const { path, code } of issues) {
      context.addIssue({ code: "custom", path: [...path], message: code });
    }
    if (issues.some(({ path }) => path[0] === "vestingYears")) return;
    const years = Number(input.vestingYears.trim());
    if (input.left.length !== years)
      context.addIssue({ code: "custom", path: ["left"], message: "length" });
    if (input.expected.length !== years - 1)
      context.addIssue({ code: "custom", path: ["expected"], message: "length" });
  });
