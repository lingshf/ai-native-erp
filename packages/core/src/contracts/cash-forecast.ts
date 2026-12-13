import { z } from "zod";
import { companyCodeSchema } from "./master-data.ts";

// FG27-A (D1185): a read-only cash forecast. A subpath export of its own (D814) holding the
// assumption field rules, the strict query schema and the response schema; the page checks its
// form with the same rules the server applies. The calculation is cash-forecast-calc.ts and the
// claim gate cash-forecast-claims.ts. Nothing here is saved: assumptions live in the page only.

export const CASH_FORECAST_MAX_WEEKS = 13;
export const CASH_FORECAST_MAX_DELAY = 90;
export const CASH_FORECAST_DEFAULT_WEEKS = 8;
/**
 * D1190: the largest absolute amount, in minor units of the base currency, any rendered slot may
 * hold, for every scale 0–4 (scale 2 shows 999,999,999,999.99; scale 0 99,999,999,999,999; scale 4
 * 9,999,999,999.9999). Any displayed limit is formatted from it at the company's scale.
 */
export const CASH_FORECAST_MAX_MINOR = 99_999_999_999_999n;

export type CashForecastOverdue = "firstWeek" | "exclude";
export const cashForecastOverdueValues = ["firstWeek", "exclude"] as const;

/** The form as typed: every field a string, so `08` and `8.0` stay distinguishable. */
export interface CashForecastForm {
  readonly month: string;
  readonly weeks: string;
  readonly arDelay: string;
  readonly apDelay: string;
  readonly overdue: CashForecastOverdue;
}
/** The canonical assumptions: what the business key, the endpoint and ✦ all use. */
export interface CashForecastAssumptions {
  readonly month: string;
  readonly weeks: number;
  readonly arDelay: number;
  readonly apDelay: number;
  readonly overdue: CashForecastOverdue;
}
export type CashForecastField = "month" | "weeks" | "arDelay" | "apDelay";
export type CashForecastFieldCode = "required" | "invalid" | "out_of_range";
export interface CashForecastIssue {
  readonly field: CashForecastField;
  readonly code: CashForecastFieldCode;
}

const MONTH = /^\d{4}-(?:0[1-9]|1[0-2])$/u;
const INTEGER = /^-?\d+$/u;
const integerRanges = {
  weeks: [1, CASH_FORECAST_MAX_WEEKS],
  arDelay: [0, CASH_FORECAST_MAX_DELAY],
  apDelay: [0, CASH_FORECAST_MAX_DELAY],
} as const;

function monthIssue(value: string): CashForecastFieldCode | undefined {
  if (value.trim() === "") return "required";
  if (!MONTH.test(value)) return "invalid";
  return value < "1900-02" || value > "9998-12" ? "out_of_range" : undefined;
}

function integerIssue(field: keyof typeof integerRanges, value: string) {
  if (value.trim() === "") return "required";
  if (!INTEGER.test(value)) return "invalid";
  const [min, max] = integerRanges[field];
  const number = Number(value);
  return number < min || number > max ? "out_of_range" : undefined;
}

/** The field's problem, or undefined when it is valid. Integers may carry leading zeros (`08`). */
export function cashForecastFieldIssue(
  field: CashForecastField,
  value: string,
): CashForecastFieldCode | undefined {
  return field === "month" ? monthIssue(value) : integerIssue(field, value);
}

/** Every field's problem in form order; an empty list means the form is valid. */
export function cashForecastIssues(form: CashForecastForm): CashForecastIssue[] {
  const fields: readonly CashForecastField[] = ["month", "weeks", "arDelay", "apDelay"];
  return fields.flatMap((field) => {
    const code = cashForecastFieldIssue(field, form[field]);
    return code ? [{ field, code }] : [];
  });
}

/** The canonical assumptions of a valid form, or undefined when any field has a problem. */
export function cashForecastAssumptions(
  form: CashForecastForm,
): CashForecastAssumptions | undefined {
  if (cashForecastIssues(form).length > 0) return undefined;
  const { month, overdue } = form;
  const [weeks, arDelay, apDelay] = [form.weeks, form.arDelay, form.apDelay].map(Number);
  return { month, weeks: weeks!, arDelay: arDelay!, apDelay: apDelay!, overdue };
}

/** The business key of a company and its canonical assumptions. */
export function cashForecastKey(company: string, assumptions: CashForecastAssumptions): string {
  const { month, weeks, arDelay, apDelay, overdue } = assumptions;
  return JSON.stringify([company, month, weeks, arDelay, apDelay, overdue]);
}

const text = z.string().max(20);
/** `GET /api/v1/cash-forecast`: strict, so an extra parameter is 400. */
export const cashForecastQuerySchema = z.strictObject({
  company: companyCodeSchema,
  month: text,
  weeks: text,
  arDelay: text,
  apDelay: text,
  overdue: z.enum(cashForecastOverdueValues),
});
export type CashForecastQuery = z.infer<typeof cashForecastQuerySchema>;

const amount = z
  .number()
  .int()
  .min(-Number(CASH_FORECAST_MAX_MINOR))
  .max(Number(CASH_FORECAST_MAX_MINOR));
const flows = z.strictObject({ inflow: amount, outflow: amount });
const week = z.number().int().min(1).max(CASH_FORECAST_MAX_WEEKS);
const fingerprint = z.string().regex(/^[0-9a-f]{64}$/u);

export const cashForecastClaimsSchema = z.strictObject({
  gap: z.discriminatedUnion("kind", [
    z.strictObject({ kind: z.literal("none") }),
    z.strictObject({
      kind: z.literal("some"),
      firstWeek: week,
      balance: amount,
      weeks: week,
    }),
  ]),
  lowest: z.strictObject({ week, balance: amount }),
  omitted: z.enum(["none", "some"]),
});

export const cashForecastWeekSchema = z.strictObject({
  week,
  from: z.iso.date(),
  to: z.iso.date(),
  inflow: amount,
  outflow: amount,
  net: amount,
  balance: amount,
});

export const cashForecastResultSchema = z.strictObject({
  company: companyCodeSchema,
  month: z.string(),
  cutoff: z.iso.date(),
  generatedAt: z.string(),
  snapshot: fingerprint,
  assumptions: z.strictObject({
    month: z.string(),
    weeks: week,
    arDelay: z.number().int().min(0).max(CASH_FORECAST_MAX_DELAY),
    apDelay: z.number().int().min(0).max(CASH_FORECAST_MAX_DELAY),
    overdue: z.enum(cashForecastOverdueValues),
  }),
  opening: amount,
  weeks: z.array(cashForecastWeekSchema).min(1).max(CASH_FORECAST_MAX_WEEKS),
  unscheduled: flows,
  excluded: flows,
  beyond: flows,
  claims: cashForecastClaimsSchema,
});
export type CashForecastResultDto = z.infer<typeof cashForecastResultSchema>;
export type CashForecastWeekDto = z.infer<typeof cashForecastWeekSchema>;
