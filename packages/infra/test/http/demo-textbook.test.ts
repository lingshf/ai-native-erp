// FAMA-02b (D842): one click creates a new sandbox teaching-sample company (TB01, TB02, …) whose
// trials equal the sample's hand-calculated constants, and leaves every existing company unchanged.
// FAMA-09 (D880): a click now creates three companies; the FA-1 one is the first of them.
import { nextTextbookCode } from "@erp/core/application";
import { textbookCatalogueSchema, textbookSampleSchema } from "@erp/core/contracts/demo-textbook";
import { openApiDocument } from "@erp/core/contracts/openapi";
import { fa1ServiceCycle as sample, textbookCatalogue } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { companyRowsHash } from "../support/textbook-company-rows.ts";
import { expectCycleResults } from "../support/textbook-expect.ts";
import { fa1HostSamples } from "../support/textbook-generated.ts";
import { createSampleCompany, postStep, startTextbookApiAt } from "../support/textbook-http.ts";

describe("nextTextbookCode", () => {
  it("takes the highest TBnn plus one and ignores other codes", () => {
    expect(nextTextbookCode([])).toBe("TB01");
    expect(nextTextbookCode(["DEFAULT", "TB01", "TB07", "TBX", "XTB09"])).toBe("TB08");
    expect(nextTextbookCode(["TB99"])).toBe("TB100");
  });
});

describe("/api/v1/demo/textbook", () => {
  it("generates TB01 then TB04, each matching FA-1, without changing an existing company", async () => {
    const { call, filename } = await startTextbookApiAt();
    await createSampleCompany(call, "REAL", sample);
    await postStep(call, "REAL", sample.steps[0]);
    const before = companyRowsHash(filename, "REAL");

    const first = (await call("POST", "/api/v1/demo/textbook", {})).companies[0];
    const second = (await call("POST", "/api/v1/demo/textbook", {})).companies[0];
    expect([first.company.code, second.company.code]).toEqual(["TB01", "TB04"]);
    for (const generated of [first, second]) {
      expect(generated.company).toMatchObject({ sandbox: true, currency: "CNY", scale: 2 });
      expect(generated.samples).toEqual(fa1HostSamples);
    }
    expect(companyRowsHash(filename, "REAL")).toBe(before);

    await expectCycleResults(call, "TB01", sample);
    await expectCycleResults(call, "TB04", sample);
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
      params: { incompleteCompany: "TB01", completedCompanies: "" },
    });
    const { items } = await call("GET", "/api/v1/companies");
    expect(items).toEqual([expect.objectContaining({ code: "TB01", sandbox: true })]);
    expect((await call("POST", "/api/v1/demo/textbook", {})).companies[0].company.code).toBe(
      "TB02",
    );
  }, 30_000);

  it("lists the catalogue with each sample's month, step count and textbook references", async () => {
    const { call } = await startTextbookApiAt();
    const { samples } = await call("GET", "/api/v1/demo/textbook");
    // FAMA §2.1 order, kept as text so each new sample adds a word, not a line.
    const order =
      "FA-1 FA-2 FA-3 MA-1 MA-2 MA-3 MA-4 FA-4 MA-5 MA-6 FA-5 MA-7 FA-6 MA-8 FA-7 MA-9 FA-8";
    const later =
      "MA-10 FA-9 MA-11 MA-12 FA-10 MA-13 MA-14 FA-11 MA-15 FA-12 FA-13 FA-14 FA-15 FA-16 FA-17 FA-18 FA-19 FA-20 MA-16 FA-21 MA-17 FA-22 MA-18 FA-23 MA-19 FA-24 MA-20 FA-25 MA-21 MA-22 FA-26 FA-27 FA-28 MA-23 MA-24 MA-25 MA-26 FA-29 FA-30 FA-31 FA-32 FA-33";
    expect(samples.map((item: { id: string }) => item.id)).toEqual(`${order} ${later}`.split(" "));
    expect(samples[0]).toEqual({
      id: "FA-1",
      title: sample.title,
      month: "2026-01",
      kind: "ledger",
      route: "/journals",
      steps: sample.steps.length,
      references: expect.any(Array),
    });
    expect(samples[0].references).toHaveLength(sample.references.length);
    expect(samples.find((listed: { id: string }) => listed.id === "MA-6")).toMatchObject({
      id: "MA-6",
      kind: "calculator",
      route: "/management/capital-budgeting",
      steps: 0,
    });
    // FAMA-14 (D922 ⑩), FAMA-16 (D936): FA-5 opens the ratios, FA-3 and FA-4 the cash flow view;
    // every other sample's summary has no `view` key.
    const fa5 = samples.find((listed: { id: string }) => listed.id === "FA-5");
    expect(fa5).toEqual({
      id: "FA-5",
      title: expect.any(String),
      month: "2026-01",
      kind: "ledger",
      route: "/ledger-reports",
      view: "ratios",
      steps: expect.any(Number),
      references: expect.any(Array),
    });
    const cashFlow = samples.filter((listed: { id: string }) =>
      ["FA-3", "FA-4"].includes(listed.id),
    );
    for (const listed of cashFlow)
      expect(listed).toMatchObject({ kind: "ledger", route: "/ledger-reports", view: "cash-flow" });
    for (const listed of samples)
      if (listed !== fa5 && !cashFlow.includes(listed)) expect(listed).not.toHaveProperty("view");
    const tail = [
      ["MA-7", "/management/activity-costing"],
      ["FA-6", "/bank-reconciliation"],
      ["MA-8", "/management/process-costing"],
      ["FA-7", "/bad-debt-allowance"],
      ["MA-9", "/management/special-order"],
      ["FA-8", "/inventory-costing"],
      ["MA-10", "/management/make-or-buy"],
      ["FA-9", "/inventory-write-down"],
      ["MA-11", "/management/keep-or-drop"],
      ["MA-12", "/management/product-mix"],
      ["FA-10", "/profit-appropriation"],
      ["MA-13", "/management/investment-center"],
      ["MA-14", "/management/transfer-pricing"],
      ["FA-11", "/deferred-tax"],
      ["MA-15", "/management/job-costing"],
      ["FA-12", "/equity-method"],
      ["FA-13", "/consolidation-elimination"],
      ["FA-14", "/lease-liability"],
      ["FA-15", "/debt-investment"],
      ["FA-16", "/fvoci-debt"],
      ["FA-17", "/fair-value-investment"],
      ["FA-18", "/expected-credit-loss"],
      ["FA-19", "/bond-payable"],
      ["FA-20", "/fixed-asset-depreciation"],
      ["MA-16", "/management/variable-costing"],
      ["FA-21", "/revenue-recognition"],
      ["MA-17", "/management/support-allocation"],
      ["FA-22", "/intangible-assets"],
      ["MA-18", "/management/joint-products"],
      ["FA-23", "/earnings-per-share"],
      ["MA-19", "/management/cash-budget"],
      ["FA-24", "/provisions"],
      ["MA-20", "/management/economic-order-quantity"],
      ["FA-25", "/borrowing-costs"],
      ["MA-21", "/management/high-low"],
      ["MA-22", "/management/sales-mix"],
      ["FA-26", "/government-grants"],
      ["FA-27", "/investment-property"],
      ["FA-28", "/asset-group-impairment"],
      ["MA-23", "/management/cost-of-capital"],
      ["MA-24", "/management/economic-value-added"],
      ["MA-25", "/management/credit-policy"],
      ["MA-26", "/management/optimal-cash-balance"],
      ["FA-29", "/share-based-payment"],
      ["FA-30", "/debt-restructuring"],
      ["FA-31", "/nonmonetary-exchange"],
      ["FA-32", "/fx-statement-translation"],
      ["FA-33", "/held-for-sale"],
    ];
    const first = -tail.length;
    for (const [index, [id, route]] of tail.entries())
      expect(samples.at(first + index)).toMatchObject({ id, kind: "calculator", route, steps: 0 });
  });

  it("after generation, strictly parses every sample in FAMA §2.1 order; FA-1's company lists FA-4 (S39)", async () => {
    const { call } = await startTextbookApiAt();
    const fa1 = (await call("POST", "/api/v1/demo/textbook", {})).companies[0].company.code;
    const catalogue = textbookCatalogueSchema.parse(await call("GET", "/api/v1/demo/textbook"));
    expect(catalogue.samples.map(({ id }) => id)).toEqual(textbookCatalogue.map(({ id }) => id));
    // When adding a sample, change only this count and the sample-count line in
    // docs/user/teaching-samples.md (FAMA-45, D1134).
    expect(catalogue.samples).toHaveLength(59);
    const host = catalogue.hosts.find(({ company }) => company === fa1);
    expect(host?.samples).toEqual(fa1HostSamples);
    expect(host?.samples).toContain("FA-4");
  }, 30_000);

  it("accepts a catalogue of up to 60 samples and refuses 61 (FAMA-45, D1134)", () => {
    const sampleNumbered = (number: number) => ({
      id: `FA-${number}`,
      title: "t",
      month: "2026-01",
      kind: "calculator",
      route: "/intangible-assets",
      steps: 0,
      references: [],
    });
    const parsesWith = (count: number) =>
      textbookCatalogueSchema.safeParse({
        samples: Array.from({ length: count }, (_, index) => sampleNumbered(index + 1)),
        hosts: [],
      }).success;
    expect(parsesWith(60)).toBe(true);
    expect(parsesWith(61)).toBe(false);
  });

  it("accepts the MA-5 and MA-6 routes and still rejects any other (FAMA-12, D905 ⑥)", () => {
    const listed = { id: "MA-5", title: "t", month: "2026-01", kind: "calculator", steps: 0 };
    const parse = (route: string) =>
      textbookSampleSchema.safeParse({ ...listed, route, references: [] }).success;
    expect(parse("/management/flexible-budget")).toBe(true);
    expect(parse("/management/capital-budgeting")).toBe(true);
    expect(parse("/management/flexible")).toBe(false);
  });

  it("accepts the ledger reports and activity costing routes and only view ratios (FAMA-14, D922 ⑩)", () => {
    const listed = { id: "FA-5", title: "t", month: "2026-01", kind: "ledger", steps: 0 };
    const parse = (fields: object) =>
      textbookSampleSchema.safeParse({ ...listed, references: [], ...fields }).success;
    expect(parse({ route: "/ledger-reports" })).toBe(true);
    expect(parse({ route: "/management/activity-costing" })).toBe(true);
    expect(parse({ route: "/ledger-reports?view=ratios" })).toBe(false);
    expect(parse({ route: "/ledger-reports", view: "ratios" })).toBe(true);
    expect(parse({ route: "/ledger-reports", view: "income" })).toBe(false);
    expect(parse({ route: "/ledger-reports", view: "" })).toBe(false);
  });

  it("accepts FA-6 and MA-8's routes and view cash-flow, keeps /reports (FAMA-16, D938)", () => {
    const listed = { id: "FA-6", title: "t", month: "2026-01", kind: "calculator", steps: 0 };
    const parse = (fields: object) =>
      textbookSampleSchema.safeParse({ ...listed, references: [], ...fields }).success;
    expect(parse({ route: "/bank-reconciliation" })).toBe(true);
    expect(parse({ route: "/management/process-costing" })).toBe(true);
    expect(parse({ route: "/reports" })).toBe(true);
    expect(parse({ route: "/ledger-reports", view: "cash-flow" })).toBe(true);
    expect(parse({ route: "/bank" })).toBe(false);
    expect(parse({ route: "/management/process" })).toBe(false);
    expect(parse({ route: "/ledger-reports", view: "cashflow" })).toBe(false);
  });

  it("accepts FA-7 and MA-9's routes together and still rejects any other (FAMA-18, D946)", () => {
    const listed = { id: "FA-7", title: "t", month: "2026-01", kind: "calculator", steps: 0 };
    const parse = (route: string) =>
      textbookSampleSchema.safeParse({ ...listed, route, references: [] }).success;
    expect(parse("/bad-debt-allowance")).toBe(true);
    expect(parse("/management/special-order")).toBe(true);
    expect(parse("/bad-debt")).toBe(false);
    expect(parse("/management/special-orders")).toBe(false);
  });

  it("accepts FA-8 and MA-10's routes together and still rejects any other (FAMA-20, D957)", () => {
    const listed = { id: "FA-8", title: "t", month: "2026-01", kind: "calculator", steps: 0 };
    const parse = (route: string) =>
      textbookSampleSchema.safeParse({ ...listed, route, references: [] }).success;
    expect(parse("/inventory-costing")).toBe(true);
    expect(parse("/management/make-or-buy")).toBe(true);
    expect(parse("/inventory")).toBe(false);
    expect(parse("/management/make-or-buy?sample=MA-10")).toBe(false);
  });

  it("accepts FA-9 and MA-11's routes together and still rejects any other (FAMA-22, D978)", () => {
    const listed = { id: "FA-9", title: "t", month: "2026-01", kind: "calculator", steps: 0 };
    const parse = (route: string) =>
      textbookSampleSchema.safeParse({ ...listed, route, references: [] }).success;
    expect(parse("/inventory-write-down")).toBe(true);
    expect(parse("/management/keep-or-drop")).toBe(true);
    expect(parse("/inventory-writedown")).toBe(false);
    expect(parse("/inventory-write-down?sample=FA-9")).toBe(false);
  });

  it("accepts MA-12, FA-10, MA-13 and MA-14's routes and still rejects any other (FAMA-24, FAMA-26, FAMA-27)", () => {
    const listed = { id: "MA-12", title: "t", month: "2026-01", kind: "calculator", steps: 0 };
    const parse = (route: string) =>
      textbookSampleSchema.safeParse({ ...listed, route, references: [] }).success;
    expect(parse("/management/product-mix")).toBe(true);
    expect(parse("/profit-appropriation")).toBe(true);
    expect(parse("/management/investment-center")).toBe(true);
    expect(parse("/management/transfer-pricing")).toBe(true);
    expect(parse("/management/product-mix?sample=MA-12")).toBe(false);
    expect(parse("/profit-distribution")).toBe(false);
  });

  it.each([
    ["FA-14", "/lease-liability", "/lease", "FAMA-32"],
    ["FA-15", "/debt-investment", "/debt", "FAMA-33"],
    ["FA-16", "/fvoci-debt", "/fvoci", "FAMA-34"],
    ["FA-17", "/fair-value-investment", "/fair-value", "FAMA-35"],
    ["FA-18", "/expected-credit-loss", "/credit-loss", "FAMA-36"],
    ["FA-19", "/bond-payable", "/bond", "FAMA-37"],
    ["FA-20", "/fixed-asset-depreciation", "/depreciation", "FAMA-38"],
    ["MA-16", "/management/variable-costing", "/variable", "FAMA-39"],
    ["FA-21", "/revenue-recognition", "/revenue", "FAMA-41"],
    ["MA-17", "/management/support-allocation", "/support", "FAMA-42"],
    ["FA-22", "/intangible-assets", "/intangible", "FAMA-43"],
    ["MA-18", "/management/joint-products", "/joint", "FAMA-44"],
    ["FA-23", "/earnings-per-share", "/earnings", "FAMA-46"],
    ["MA-19", "/management/cash-budget", "/cash", "FAMA-47"],
    ["FA-24", "/provisions", "/provision", "FAMA-48"],
    ["MA-20", "/management/economic-order-quantity", "/economic", "FAMA-49"],
    ["FA-25", "/borrowing-costs", "/borrowing", "FAMA-50"],
    ["MA-21", "/management/high-low", "/high", "FAMA-51"],
    ["MA-22", "/management/sales-mix", "/sales", "FAMA-53"],
    ["FA-26", "/government-grants", "/government", "FAMA-52"],
    ["FA-27", "/investment-property", "/investment", "FAMA-54"],
    ["FA-28", "/asset-group-impairment", "/asset", "FAMA-55"],
    ["MA-23", "/management/cost-of-capital", "/management/cost", "FAMA-56"],
    ["MA-24", "/management/economic-value-added", "/management/economic", "FAMA-57"],
    ["MA-25", "/management/credit-policy", "/management/credit", "FAMA-60"],
    ["MA-26", "/management/optimal-cash-balance", "/management/optimal", "FAMA-61"],
    ["FA-29", "/share-based-payment", "/share", "FAMA-58"],
    ["FA-30", "/debt-restructuring", "/debt", "FAMA-59"],
    ["FA-31", "/nonmonetary-exchange", "/nonmonetary", "FAMA-62"],
    ["FA-32", "/fx-statement-translation", "/fx-statement", "FAMA-63"],
    ["FA-33", "/held-for-sale", "/held", "FAMA-64"],
  ])("accepts %s's route %s and still rejects any other (%s)", (id, route, other) => {
    const listed = { id, title: "t", month: "2026-01", kind: "calculator", steps: 0 };
    const parse = (route: string) =>
      textbookSampleSchema.safeParse({ ...listed, route, references: [] }).success;
    expect(parse(route)).toBe(true);
    expect(parse(`${route}?sample=${id}`)).toBe(false);
    expect(parse(other)).toBe(false);
  });

  it("accepts FA-13's route and still rejects any other (FAMA-31)", () => {
    const listed = { id: "FA-13", title: "t", month: "2026-01", kind: "calculator", steps: 0 };
    const parse = (route: string) =>
      textbookSampleSchema.safeParse({ ...listed, route, references: [] }).success;
    expect(parse("/consolidation-elimination")).toBe(true);
    expect(parse("/consolidation-elimination?sample=FA-13")).toBe(false);
    expect(parse("/consolidation")).toBe(false);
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
