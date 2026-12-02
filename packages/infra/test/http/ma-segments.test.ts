// FAMA-06 (D862 AC3, AC5): every allocation issue code over HTTP, the 50-value limit, the
// not-found cases and a deactivated value. Each failing or succeeding read leaves the file
// unchanged: an all-table hash plus `PRAGMA data_version` from an independent connection.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ma3Allocation as sample } from "@erp/core/textbook";
import { snapshotCompanyDb, watchCommits } from "../support/company-db-snapshot.ts";
import { type Body, type Call, openTextbookApi } from "../support/textbook-http.ts";
import {
  ma3AllocationRequest,
  postMa3Steps,
  seedMa3Company,
  segmentsUrl,
  writeDimension,
} from "../support/ma3-segments.ts";

const company = "MA3";
let base: string;
let call: Call;
let filename: string;
let close: () => Promise<void>;
let values: Record<string, Body>;

/** The raw status and body; the request must leave the database file untouched. */
async function readOnly(method: "GET" | "POST", url: string, payload?: object) {
  const commits = watchCommits(filename);
  try {
    const before = { hash: snapshotCompanyDb(filename).hash, commits: commits.version() };
    const response = await fetch(new URL(url, base), {
      method,
      ...(payload
        ? { headers: { "content-type": "application/json" }, body: JSON.stringify(payload) }
        : {}),
    });
    const body: Body = await response.json();
    expect({ hash: snapshotCompanyDb(filename).hash, commits: commits.version() }).toEqual(before);
    return { status: response.status, body };
  } finally {
    commits.close();
  }
}
const issue = (reply: { status: number; body: Body }) => ({
  status: reply.status,
  issue: reply.body.fieldErrors?.[0] ?? null,
});
const rejected = (path: string, rule: string) => ({
  status: 400,
  issue: { path, messageKey: `api.error.ma.${rule}` },
});
const allocation = (patch: object) =>
  readOnly("POST", "/api/v1/ma/allocation", { ...ma3AllocationRequest(company), ...patch });

beforeAll(async () => {
  ({ base, call, filename, close } = await openTextbookApi());
  values = await seedMa3Company(call, company);
  await postMa3Steps(call, company);
}, 30_000);
afterAll(() => close());

describe("allocation issues (AC3)", () => {
  const targets = sample.allocation.targets;
  it.each([
    ["not_expense_account", "account", { account: "4000" }],
    [
      "too_many_targets",
      "targets",
      { targets: Array.from({ length: 51 }, (_, i) => ({ value: `V${i}`, driver: "1" })) },
    ],
    [
      "source_in_targets",
      "targets.1.value",
      { targets: [targets[0], { value: "ADMIN", driver: "1" }] },
    ],
    ["duplicate_target", "targets.1.value", { targets: [targets[0], targets[0]] }],
    [
      "driver_not_positive",
      "targets.1.driver",
      { targets: [targets[0], { value: "DESIGN", driver: "0" }] },
    ],
    ["unknown_value", "targets.1.value", { targets: [targets[0], { value: "NOPE", driver: "1" }] }],
    ["nothing_to_allocate", "source", { month: "2026-02" }],
  ])("%s at %s", async (rule, path, patch) => {
    expect(issue(await allocation(patch))).toEqual(rejected(path, rule));
  });
  it("answers malformed bodies and missing references with 400 / 404, without writing", async () => {
    expect((await allocation({ targets: [targets[0]] })).status).toBe(400);
    expect(
      (await allocation({ targets: [targets[0], { value: "DESIGN", driver: "x" }] })).status,
    ).toBe(400);
    expect((await allocation({ company: "NONE" })).status).toBe(404);
    expect((await allocation({ month: "2030-01" })).status).toBe(404);
    expect((await allocation({ dimension: "COST" })).status).toBe(404);
  });
  it("omits a target whose share rounds to 0 and stays balanced and previewable", async () => {
    const [kept, tiny] = [targets[1], targets[0]].map((target) => target?.value ?? "");
    const patch = {
      targets: [
        { value: tiny, driver: "1" },
        { value: kept, driver: "1000000000" },
      ],
    };
    const reply = await allocation(patch);
    expect(reply.status).toBe(200);
    const lines: { debit: string; credit: string; dimensions: Record<string, string> }[] =
      reply.body.lines;
    expect(
      lines.map((line) => [...Object.values(line.dimensions), line.debit, line.credit]),
    ).toEqual([
      [kept, "18000.00", "0"],
      ["ADMIN", "0", "18000.00"],
    ]);
    expect(reply.body.memo).toContain("1 : 1000000000");
    const preview = await readOnly("POST", "/api/v1/journals/preview", {
      company,
      draft: reply.body,
    });
    expect(preview.status).toBe(200);
  });
});

describe("segments reads", () => {
  it("is 404 for a missing company, period or dimension and 400 for a malformed query", async () => {
    expect((await readOnly("GET", segmentsUrl("NONE"))).status).toBe(404);
    expect((await readOnly("GET", segmentsUrl(company, "2030-01"))).status).toBe(404);
    const other = `/api/v1/ma/segments?company=${company}&month=2026-01`;
    expect((await readOnly("GET", `${other}&dimension=COST`)).status).toBe(404);
    expect((await readOnly("GET", `${other}&dimension=dept`)).status).toBe(400);
  });
  it("refuses more than 50 values with too_many_values", async () => {
    await seedMa3Company(
      call,
      "WIDE",
      Array.from({ length: 51 }, (_, i) => ({
        code: `V${String(i).padStart(2, "0")}`,
        name: `V${i}`,
      })),
    );
    expect(issue(await readOnly("GET", segmentsUrl("WIDE")))).toEqual(
      rejected("dimension", "too_many_values"),
    );
  });
});

describe("a deactivated value (AC5)", () => {
  beforeAll(async () => {
    const deactivate = (config: Body) =>
      call("PUT", "/api/v1/dimensions", { company, config: { ...config, active: false } });
    await deactivate(values.DESIGN);
    const idle = await writeDimension(call, company, {
      kind: "value",
      dimension: "DEPT",
      code: "IDLE",
      name: "Idle",
    });
    await deactivate(idle);
  });
  it("keeps DESIGN as a historical column with the same amounts and hides an idle one", async () => {
    const { status, body } = await readOnly("GET", segmentsUrl(company));
    expect(status).toBe(200);
    expect(body.columns.map((column: Body) => [column.code, column.active])).toEqual([
      ["ADMIN", true],
      ["DESIGN", false],
      ["SALES", true],
    ]);
    const { DESIGN } = sample.expected.before.columns;
    expect(body.columns[1]).toMatchObject(DESIGN!);
  });
  it("rejects DESIGN as a target or as the source with reference", async () => {
    expect(issue(await allocation({}))).toEqual(rejected("targets.1.value", "reference"));
    const fromDesign = {
      source: "DESIGN",
      targets: [
        { value: "ADMIN", driver: "1" },
        { value: "SALES", driver: "1" },
      ],
    };
    expect(issue(await allocation(fromDesign))).toEqual(rejected("source", "reference"));
  });
});
