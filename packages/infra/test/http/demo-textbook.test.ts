// FAMA-02b (D842): one click creates a new sandbox teaching-sample company (TB01, TB02, …) whose
// trials equal the sample's hand-calculated constants, and leaves every existing company unchanged.
import { createHash } from "node:crypto";
import Database from "better-sqlite3";
import { nextTextbookCode } from "@erp/core/application";
import { openApiDocument } from "@erp/core/contracts/openapi";
import { fa1ServiceCycle as sample } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { expectCycleResults } from "../support/textbook-expect.ts";
import { createSampleCompany, postStep, startTextbookApiAt } from "../support/textbook-http.ts";

/** Hash of every row, in every table, whose `company_id` is `code` (D832-style evidence). */
function companyRowsHash(filename: string, code: string): string {
  const db = new Database(filename, { readonly: true, fileMustExist: true });
  try {
    const hash = createHash("sha256");
    const tables = db
      .prepare("SELECT name FROM sqlite_schema WHERE type='table' ORDER BY name")
      .pluck()
      .all() as string[];
    for (const table of tables) {
      const columns = db.prepare(`PRAGMA table_info("${table}")`).all() as { name: string }[];
      if (!columns.some((column) => column.name === "company_id")) continue;
      const order = columns.map((_, index) => index + 1).join(",");
      const rows = db
        .prepare(`SELECT * FROM "${table}" WHERE company_id = ? ORDER BY ${order}`)
        .raw();
      hash.update(`${table}\n${JSON.stringify(rows.all(code))}\n`);
    }
    return hash.digest("hex");
  } finally {
    db.close();
  }
}

describe("nextTextbookCode", () => {
  it("takes the highest TBnn plus one and ignores other codes", () => {
    expect(nextTextbookCode([])).toBe("TB01");
    expect(nextTextbookCode(["DEFAULT", "TB01", "TB07", "TBX", "XTB09"])).toBe("TB08");
    expect(nextTextbookCode(["TB99"])).toBe("TB100");
  });
});

describe("/api/v1/demo/textbook", () => {
  it("generates TB01 then TB02, each matching FA-1, without changing an existing company", async () => {
    const { call, filename } = await startTextbookApiAt();
    await createSampleCompany(call, "REAL", sample);
    await postStep(call, "REAL", sample.steps[0]);
    const before = companyRowsHash(filename, "REAL");

    const first = await call("POST", "/api/v1/demo/textbook", {});
    const second = await call("POST", "/api/v1/demo/textbook", {});
    expect([first.company.code, second.company.code]).toEqual(["TB01", "TB02"]);
    for (const generated of [first, second]) {
      expect(generated.company).toMatchObject({ sandbox: true, currency: "CNY", scale: 2 });
      expect(generated.samples).toEqual(["FA-1"]);
    }
    expect(companyRowsHash(filename, "REAL")).toBe(before);

    await expectCycleResults(call, "TB01", sample);
    await expectCycleResults(call, "TB02", sample);
    // Two real generations (≤ 3 s p95 each, D856 ⑨) plus a server start: 15 s is too tight under load.
  }, 30_000);

  it("names the company it created when posting then fails, and the next click takes the next code", async () => {
    const { call, base } = await startTextbookApiAt("TB01");
    const response = await fetch(new URL("/api/v1/demo/textbook", base), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
    });
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({
      code: "UNAVAILABLE",
      params: { incompleteCompany: "TB01" },
    });
    const { items } = await call("GET", "/api/v1/companies");
    expect(items).toEqual([expect.objectContaining({ code: "TB01", sandbox: true })]);
    expect((await call("POST", "/api/v1/demo/textbook", {})).company.code).toBe("TB02");
  }, 30_000);

  it("lists the catalogue with each sample's month, step count and textbook references", async () => {
    const { call } = await startTextbookApiAt();
    const { samples } = await call("GET", "/api/v1/demo/textbook");
    expect(samples).toEqual([
      {
        id: "FA-1",
        title: sample.title,
        month: "2026-01",
        steps: sample.steps.length,
        references: expect.any(Array),
      },
    ]);
    expect(samples[0].references).toHaveLength(sample.references.length);
  });

  it("rejects a query string, a non-JSON body and a non-empty body without creating a company", async () => {
    const { call, base } = await startTextbookApiAt();
    const url = new URL("/api/v1/demo/textbook", base);
    const send = (target: URL | string, init: RequestInit) =>
      fetch(target, init).then((response) => response.status);
    const json = { "content-type": "application/json" };
    expect(await send(`${url}?x=1`, { method: "GET" })).toBe(400);
    expect(await send(url, { method: "POST", body: "{}" })).toBe(415);
    expect(await send(url, { method: "POST", headers: json, body: '{"code":"X"}' })).toBe(400);
    expect(await send(url, { method: "DELETE" })).toBe(405);
    const codes = (await call("GET", "/api/v1/companies")).items.map(
      (company: { code: string }) => company.code,
    );
    expect(codes).toEqual([]);
  });

  it("is documented in the OpenAPI document with both operations", () => {
    const path = openApiDocument.paths["/api/v1/demo/textbook"];
    expect(path?.get?.operationId).toBe("listTextbookSamples");
    expect(path?.post?.operationId).toBe("generateTextbookCompany");
    expect(openApiDocument.components.schemas).toHaveProperty("TextbookGenerated");
  });
});
