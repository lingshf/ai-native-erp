import { z } from "zod";
import { tradeContractParts } from "./trade-documents.ts";

const { day, limit } = tradeContractParts;

// FX-02 (fx design §4, §6.3, §6.5): currency register, rate versions, foreign accounts, settings.
// Ranges mirror FX-01 constants; the service re-checks with them (contracts cannot import domain).
const currencyCode = z.string().regex(/^[A-Z]{3}$/u);
const accountCode = z.string().regex(/^[1-9]\d{3}$/u);
const rateType = z.enum(["spot", "closing"]);
const factor = z.literal([1, 10, 100, 1000, 10000]);
const recordedAt = z.string().min(1).max(40);
const version = z.number().int().min(1).max(Number.MAX_SAFE_INTEGER);
/** A rate-list cursor: the last row's valid_from and version, `YYYY-MM-DD.n`. */
const rateCursor = z.string().regex(/^\d{4}-\d{2}-\d{2}\.[1-9]\d{0,8}$/u);
/** A settings-list cursor: the last revision returned. */
const revisionCursor = z.string().regex(/^[1-9]\d{0,8}$/u);
const pageOf = <T extends z.ZodType, C extends z.ZodType>(item: T, cursor: C) =>
  z.strictObject({ items: z.array(item).max(500), nextCursor: cursor.nullable() });
const pageQuery = <C extends z.ZodType>(cursor: C) =>
  z.strictObject({ limit, cursor: cursor.optional() });

export const fxCurrencyInputSchema = z.strictObject({
  code: currencyCode,
  scale: z.number().int().min(0).max(4),
});
export const fxCurrencySchema = fxCurrencyInputSchema.extend({ active: z.boolean(), recordedAt });
export const fxCurrencyPageSchema = pageOf(fxCurrencySchema, currencyCode);
export const fxCurrencyListQuerySchema = pageQuery(currencyCode);
/** Deactivation carries no fields; the body is an empty JSON object. */
export const fxDeactivateInputSchema = z.strictObject({});

export const fxRateInputSchema = z.strictObject({
  type: rateType,
  currency: currencyCode,
  validFrom: day,
  /** Positive decimal text with at most 8 decimals. */
  rate: z.string().min(1).max(40),
  factor,
  note: z.string().max(200).optional(),
});
export const fxRateSchema = z.strictObject({
  type: rateType,
  currency: currencyCode,
  validFrom: day,
  version,
  rate: z.string().regex(/^\d+\.\d{8}$/u),
  factor,
  note: z.string().max(200),
  recordedAt,
});
export const fxRatePageSchema = pageOf(fxRateSchema, rateCursor);
export const fxRateListQuerySchema = z.strictObject({
  type: rateType,
  currency: currencyCode,
  from: day.optional(),
  to: day.optional(),
  limit,
  cursor: rateCursor.optional(),
});
export const fxEffectiveRateQuerySchema = z.strictObject({
  type: rateType,
  currency: currencyCode,
  date: day,
});

export const fxAccountCurrencyInputSchema = z.strictObject({
  account: accountCode,
  currency: currencyCode,
});
export const fxAccountCurrencySchema = fxAccountCurrencyInputSchema.extend({ recordedAt });
/** FX-08c: registered cash accounts by account code, at most 100 a page. */
export const fxAccountCurrencyPageSchema = z.strictObject({
  items: z.array(fxAccountCurrencySchema).max(100),
  nextCursor: accountCode.nullable(),
});
export const fxAccountCurrencyListQuerySchema = z.strictObject({
  limit: z
    .string()
    .regex(/^(?:[1-9]\d?|100)$/u)
    .default("100"),
  cursor: accountCode.optional(),
});

export const fxSettingsInputSchema = z.strictObject({
  realizedGain: accountCode,
  realizedLoss: accountCode,
  unrealizedGain: accountCode,
  unrealizedLoss: accountCode,
  effectiveFrom: day,
});
export const fxSettingsSchema = fxSettingsInputSchema.extend({ revision: version, recordedAt });
export const fxSettingsPageSchema = pageOf(fxSettingsSchema, revisionCursor);
export const fxSettingsListQuerySchema = pageQuery(revisionCursor);
export const fxEffectiveSettingsQuerySchema = z.strictObject({ date: day });

export const fxCurrencyCodeSchema = currencyCode;
export type FxCurrencyDto = z.infer<typeof fxCurrencySchema>;
export type FxRateDto = z.infer<typeof fxRateSchema>;
export type FxSettingsDto = z.infer<typeof fxSettingsSchema>;
export type FxAccountCurrencyDto = z.infer<typeof fxAccountCurrencySchema>;
