// FAMA-06 (D862) test support: the MA-3 company, its department dimension and January's six
// entries, all through the public HTTP API.
import { ma3Allocation as sample } from "@erp/core/textbook";
import { type Body, type Call, createSampleCompany, postStep } from "./textbook-http.ts";

const span = { revision: 0, active: true, from: "2026-01-01", to: "2026-12-31" };
export const dimensionsUrl = "/api/v1/dimensions";

/** POSTs one dimension configuration (dimension, value or account structure) for `company`. */
export const writeDimension = (call: Call, company: string, config: object) =>
  call("POST", dimensionsUrl, { company, config: { ...span, ...config } });

/**
 * The MA-3 company with DEPT optional on 4000 and 5300; `values` defaults to the sample's.
 * Returns the saved value configurations by code, for later edits.
 */
export async function seedMa3Company(
  call: Call,
  company: string,
  values = sample.dimension.values,
) {
  const { code, name, accounts } = sample.dimension;
  await createSampleCompany(call, company, sample);
  await writeDimension(call, company, { kind: "dimension", code, name });
  const saved: Record<string, Body> = {};
  for (const value of values)
    saved[value.code] = await writeDimension(call, company, {
      kind: "value",
      dimension: code,
      ...value,
    });
  for (const account of accounts)
    await writeDimension(call, company, {
      kind: "structure",
      code: account,
      required: [],
      optional: [code],
      forbidden: [],
      allowed: [],
      fixed: {},
      conditionals: [],
    });
  return saved;
}

/** Posts the sample's six January entries (before the allocation). */
export async function postMa3Steps(call: Call, company: string) {
  for (const step of sample.steps)
    await postStep(call, company, {
      ...step,
      kind: "normal",
      lines: step.lines.map(({ value, ...line }) => ({
        ...line,
        dimensions: value ? { [sample.dimension.code]: value } : {},
      })),
    });
}

/** The segments URL for MA-3's month and dimension. */
export const segmentsUrl = (company: string, month = sample.company.month) =>
  `/api/v1/ma/segments?company=${company}&month=${month}&dimension=${sample.dimension.code}`;

/** The sample's allocation request for `company`. */
export const ma3AllocationRequest = (company: string, language: "zh" | "en" = "zh") => ({
  company,
  month: sample.company.month,
  account: sample.allocation.account,
  dimension: sample.dimension.code,
  source: sample.allocation.source,
  targets: sample.allocation.targets,
  language,
});
