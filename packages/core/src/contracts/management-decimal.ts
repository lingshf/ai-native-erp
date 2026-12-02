import { z } from "zod";

/** A signed decimal string: how the management accounting endpoints carry amounts (D844). */
export const decimalStringSchema = z
  .string()
  .max(40)
  .regex(/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/u);
