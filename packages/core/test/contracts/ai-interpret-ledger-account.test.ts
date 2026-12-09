import { describe, expect, it } from "vitest";
import { aiInterpretRequestSchema } from "../../src/contracts/ai-interpret.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";

// AI-25 (D1088) AC1: both snapshot numbers are required, the filter is a pair, unknown keys fail —
// on the server's strict schema; the browser's light schema only knows the scope's shape.
const scope = {
  kind: "ledgerAccount",
  account: "1403",
  stage: "adjusted",
  watermark: 7,
  accountRevision: 3,
};
const body = (changes: object = {}, drop?: string) => {
  const next: Record<string, unknown> = { ...scope, ...changes };
  if (drop) delete next[drop];
  return { company: "AI", month: "2026-02", scope: next, teaching: true, language: "zh" };
};
const server = (value: object) => aiInterpretServerRequestSchema.safeParse(value).success;

describe("ledgerAccount request contract (AI-25 AC1)", () => {
  it("accepts a snapshot with or without a dimension filter, including unassigned", () => {
    expect(server(body())).toBe(true);
    expect(server(body({ dimension: "DEPT", value: "OPS1" }))).toBe(true);
    expect(server(body({ dimension: "DEPT", value: "~" }))).toBe(true);
    expect(aiInterpretRequestSchema.safeParse(body()).success).toBe(true);
  });

  it("rejects a missing snapshot number, an unpaired filter or an unknown key", () => {
    expect(server(body({}, "watermark"))).toBe(false);
    expect(server(body({}, "accountRevision"))).toBe(false);
    expect(server(body({ dimension: "DEPT" }))).toBe(false);
    expect(server(body({ value: "OPS1" }))).toBe(false);
    expect(server(body({ memo: "x" }))).toBe(false);
  });

  it("rejects bad codes, stages and snapshot numbers", () => {
    for (const changes of [
      { account: "0999" },
      { stage: "closing" },
      { watermark: -1 },
      { accountRevision: 1.5 },
      { dimension: "dept", value: "OPS1" },
    ])
      expect(server(body(changes)), JSON.stringify(changes)).toBe(false);
  });
});
