// AI-02 (D851): the per-field issue collector for the narrow model output, and the wire bounds of
// the issue list it returns.
import type { AiIntentIssue, AiIntentPath } from "./ai-intent.ts";

export type Json = Record<string, unknown>;
export const isRecord = (value: unknown): value is Json =>
  value !== null && typeof value === "object" && !Array.isArray(value);
export const code = /^[A-Z0-9][A-Z0-9_.:-]{0,59}$/u;
export const account = /^[1-9]\d{3}$/u;
export const currencyCode = /^[A-Z]{3}$/u;
export const positive = /^(?:0|[1-9]\d{0,11})(?:\.\d{1,6})?$/u;
export const dimensionCode = /^[A-Z][A-Z0-9_]{0,31}$/u;
export const dimensionValue = /^[A-Z0-9][A-Z0-9_-]{0,39}$/u;

/**
 * Wire bounds of an issue list (`aiIntentIssueSchema` / `aiIntentResultSchema`). Every field issue
 * is kept up to `issues`; past it the last slot reports `too_many_issues`. A path segment longer
 * than `segment` (an arbitrary extra key) is shortened with "…".
 */
export const aiIntentIssueLimits = { issues: 500, segment: 60 } as const;
const segment = (part: string | number) =>
  typeof part === "string" && part.length > aiIntentIssueLimits.segment
    ? `${part.slice(0, aiIntentIssueLimits.segment - 1)}…`
    : part;
export function bounded(issues: readonly AiIntentIssue[]): readonly AiIntentIssue[] {
  const { issues: max } = aiIntentIssueLimits;
  return issues.length <= max
    ? issues
    : [...issues.slice(0, max - 1), { path: [], code: "too_many_issues" }];
}

/** Collects one issue per field: `required` (absent or null), `unexpected` (extra key), `invalid`. */
export class Fields {
  readonly issues: AiIntentIssue[] = [];
  object(value: unknown, path: AiIntentPath, required: string[], optional: string[] = []) {
    if (!isRecord(value)) return this.fail(path, "invalid");
    for (const key of Object.keys(value))
      if (!required.includes(key) && !optional.includes(key))
        this.fail([...path, key], "unexpected");
    for (const key of required) if (value[key] == null) this.fail([...path, key], "required");
    return value;
  }
  text(value: unknown, path: AiIntentPath, max: number, pattern?: RegExp) {
    if (value == null) return undefined;
    const text = typeof value === "number" && Number.isFinite(value) ? String(value) : value;
    if (
      typeof text === "string" &&
      text.trim() &&
      text.length <= max &&
      (!pattern || pattern.test(text))
    )
      return text;
    return this.fail(path, "invalid");
  }
  amount(value: unknown, path: AiIntentPath) {
    const text = this.text(value, path, 19, positive);
    return text !== undefined && /[1-9]/u.test(text) ? text : text && this.fail(path, "invalid");
  }
  list(value: unknown, path: AiIntentPath, min: number, max: number): unknown[] {
    if (value == null) return [];
    if (Array.isArray(value) && value.length >= min && value.length <= max) return value;
    this.fail(path, "invalid");
    return [];
  }
  oneOf<T extends string>(value: unknown, path: AiIntentPath, allowed: readonly T[]) {
    if (value == null) return undefined;
    return allowed.includes(value as T) ? (value as T) : this.fail(path, "invalid");
  }
  fail(path: AiIntentPath, issue: string): undefined {
    this.issues.push({ path: path.map(segment), code: issue });
    return undefined;
  }
}
