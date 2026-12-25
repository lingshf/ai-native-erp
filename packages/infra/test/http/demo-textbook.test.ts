// FAMA-02b (D842): one click creates a new sandbox teaching-sample company (TB01, TB02, …) whose
// trials equal the sample's hand-calculated constants, and leaves every existing company unchanged.
// FAMA-09 (D880): a click now creates three companies; the FA-1 one is the first of them.
import { nextTextbookCode } from "@erp/core/application";
import {
  type TextbookSampleDto,
  textbookCatalogueSchema,
  textbookSampleGroups,
  textbookSampleSections,
  textbookSampleSchema,
} from "@erp/core/contracts/demo-textbook";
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
  it("generates TB01 then TB05, each matching FA-1, without changing an existing company", async () => {
    const { call, filename } = await startTextbookApiAt();
    await createSampleCompany(call, "REAL", sample);
    await postStep(call, "REAL", sample.steps[0]);
    const before = companyRowsHash(filename, "REAL");

    const first = (await call("POST", "/api/v1/demo/textbook", {})).companies[0];
    const second = (await call("POST", "/api/v1/demo/textbook", {})).companies[0];
    expect([first.company.code, second.company.code]).toEqual(["TB01", "TB05"]);
    for (const generated of [first, second]) {
      expect(generated.company).toMatchObject({ sandbox: true, currency: "CNY", scale: 2 });
      expect(generated.samples).toEqual(fa1HostSamples);
    }
    expect(companyRowsHash(filename, "REAL")).toBe(before);

    await expectCycleResults(call, "TB01", sample);
    await expectCycleResults(call, "TB05", sample);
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
      "MA-10 FA-9 MA-11 MA-12 FA-10 MA-13 MA-14 FA-11 MA-15 FA-12 FA-13 FA-14 FA-15 FA-16 FA-17 FA-18 FA-19 FA-20 MA-16 FA-21 MA-17 FA-22 MA-18 FA-23 MA-19 FA-24 MA-20 FA-25 MA-21 MA-22 FA-26 FA-27 FA-28 MA-23 MA-24 MA-25 MA-26 MA-27 MA-28 MA-29 MA-30 MA-31 MA-32 MA-33 FA-29 FA-30 FA-31 FA-32 FA-33 FA-34 FA-35 FA-36 FA-38 MA-34 MA-35 FA-39 MA-36 MA-37 FA-40 MA-38 FA-41 MA-39 FA-42 MA-40 FA-43 MA-41 FA-44 MA-42 FA-45 MA-43 FA-46 MA-44 FA-47 MA-45 FA-48 MA-46 FA-37";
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
      ["MA-27", "/management/financial-leverage"],
      ["MA-28", "/management/dividend-policy"],
      ["MA-29", "/management/funding-need-forecast"],
      ["MA-30", "/management/bond-valuation"],
      ["MA-31", "/management/stock-valuation"],
      ["MA-32", "/management/enterprise-valuation"],
      ["MA-33", "/management/product-pricing"],
      ["FA-29", "/share-based-payment"],
      ["FA-30", "/debt-restructuring"],
      ["FA-31", "/nonmonetary-exchange"],
      ["FA-32", "/fx-statement-translation"],
      ["FA-33", "/held-for-sale"],
      ["FA-34", "/subsequent-events"],
      ["FA-35", "/error-correction"],
      ["FA-36", "/accounting-policy-change"],
      ["FA-38", "/lessor-lease"],
      ["MA-34", "/management/lease-or-buy"],
      ["MA-35", "/management/option-valuation"],
      ["FA-39", "/business-combination"],
      ["MA-36", "/management/sustainable-growth"],
      ["MA-37", "/management/short-term-financing"],
      ["FA-40", "/fair-value-measurement"],
      ["MA-38", "/management/portfolio-risk"],
      ["FA-41", "/defined-benefit-plan"],
      ["MA-39", "/management/convertible-bond"],
      ["FA-42", "/equity-method-transition"],
      ["MA-40", "/management/project-sensitivity"],
      ["FA-43", "/sale-leaseback"],
      ["MA-41", "/management/managerial-statement-analysis"],
      ["FA-44", "/variable-consideration"],
      ["MA-42", "/management/working-capital-financing"],
      ["FA-45", "/customer-loyalty-points"],
      ["MA-43", "/management/safety-stock"],
      ["FA-46", "/sales-with-right-of-return"],
      ["MA-44", "/management/gradual-supply"],
      ["FA-47", "/contract-costs"],
      ["MA-45", "/management/unequal-life-projects"],
      ["FA-48", "/significant-financing"],
      ["MA-46", "/management/capital-structure"],
    ];
    // FA-37 (D1304), a ledger sample, follows the calculators.
    const first = -tail.length - 1;
    for (const [index, [id, route]] of tail.entries())
      expect(samples.at(first + index)).toMatchObject({ id, kind: "calculator", route, steps: 0 });
    expect(samples.at(-1)).toMatchObject({ id: "FA-37", kind: "ledger", route: "/journals" });
  });

  it("after generation, strictly parses every sample in FAMA §2.1 order; FA-1's company lists FA-4 (S39)", async () => {
    const { call } = await startTextbookApiAt();
    const fa1 = (await call("POST", "/api/v1/demo/textbook", {})).companies[0].company.code;
    const catalogue = textbookCatalogueSchema.parse(await call("GET", "/api/v1/demo/textbook"));
    expect(catalogue.samples.map(({ id }) => id)).toEqual(textbookCatalogue.map(({ id }) => id));
    // When adding a sample, change only this count and the sample-count line in
    // docs/user/teaching-samples.md (FAMA-45, D1134).
    expect(catalogue.samples).toHaveLength(94);
    const host = catalogue.hosts.find(({ company }) => company === fa1);
    expect(host?.samples).toEqual(fa1HostSamples);
    expect(host?.samples).toContain("FA-4");
  }, 30_000);

  it("groups the served catalogue by section and chapter (UI-20, D1257 ①)", async () => {
    const { call } = await startTextbookApiAt();
    const { samples } = textbookCatalogueSchema.parse(await call("GET", "/api/v1/demo/textbook"));
    const groups = textbookSampleGroups(samples);
    // The sample that is added later adds itself here (D1257 ⑤); rerun
    // design/tasks/UI-20-evidence/measure-ui20.ts to see its group.
    expect(
      groups.map(({ section, chapter, samples }) => [
        section,
        chapter,
        samples.map(({ id }) => id),
      ]),
    ).toEqual([
      ["FA", "总论", ["FA-1"]],
      ["FA", "存货", ["FA-2", "FA-8", "FA-9"]],
      ["FA", "财务报告", ["FA-3", "FA-4", "FA-13"]],
      ["FA", "财务报表分析", ["FA-5"]],
      ["FA", "金融资产", ["FA-6"]],
      ["FA", "金融工具", ["FA-7", "FA-15", "FA-16", "FA-17", "FA-18", "FA-19"]],
      ["FA", "所有者权益", ["FA-10"]],
      ["FA", "所得税", ["FA-11"]],
      ["FA", "长期股权投资", ["FA-12", "FA-42"]],
      ["FA", "租赁", ["FA-14", "FA-38", "FA-43"]],
      ["FA", "固定资产", ["FA-20"]],
      ["FA", "收入", ["FA-21", "FA-44", "FA-45", "FA-46", "FA-47", "FA-48"]],
      ["FA", "无形资产", ["FA-22"]],
      ["FA", "每股收益", ["FA-23"]],
      ["FA", "或有事项", ["FA-24"]],
      ["FA", "借款费用", ["FA-25"]],
      ["FA", "政府补助", ["FA-26"]],
      ["FA", "投资性房地产", ["FA-27"]],
      ["FA", "资产减值", ["FA-28"]],
      ["FA", "股份支付", ["FA-29"]],
      ["FA", "债务重组", ["FA-30"]],
      ["FA", "非货币性资产交换", ["FA-31"]],
      ["FA", "外币折算", ["FA-32"]],
      ["FA", "持有待售的非流动资产、处置组和终止经营", ["FA-33"]],
      ["FA", "资产负债表日后事项", ["FA-34"]],
      ["FA", "会计政策、会计估计变更和差错更正", ["FA-35", "FA-36"]],
      ["FA", "企业合并", ["FA-39"]],
      ["FA", "公允价值计量", ["FA-40"]],
      ["FA", "职工薪酬", ["FA-41", "FA-37"]],
      ["MA", "本量利分析", ["MA-1", "MA-22"]],
      ["MA", "标准成本法", ["MA-2", "MA-5"]],
      ["MA", "产品成本计算", ["MA-3", "MA-8", "MA-15", "MA-17", "MA-18"]],
      ["MA", "全面预算", ["MA-4", "MA-19"]],
      ["MA", "投资项目资本预算", ["MA-6", "MA-40", "MA-45"]],
      ["MA", "作业成本法", ["MA-7"]],
      ["MA", "短期经营决策", ["MA-9", "MA-10", "MA-11", "MA-12", "MA-33"]],
      ["MA", "业绩评价", ["MA-13", "MA-24"]],
      ["MA", "责任会计", ["MA-14"]],
      ["MA", "变动成本法", ["MA-16"]],
      ["MA", "营运资本管理", ["MA-20", "MA-25", "MA-26", "MA-37", "MA-42", "MA-43", "MA-44"]],
      ["MA", "成本性态分析", ["MA-21"]],
      ["MA", "资本成本", ["MA-23"]],
      ["MA", "资本结构", ["MA-27", "MA-46"]],
      ["MA", "股利分配、股票分割与股票回购", ["MA-28"]],
      ["MA", "财务报表分析和财务预测", ["MA-29", "MA-36", "MA-41"]],
      ["MA", "债券、股票价值评估", ["MA-30", "MA-31"]],
      ["MA", "企业价值评估", ["MA-32"]],
      ["MA", "长期筹资", ["MA-34", "MA-39"]],
      ["MA", "期权价值评估", ["MA-35"]],
      ["MA", "价值评估基础", ["MA-38"]],
    ]);
    const grouped = groups.flatMap(({ samples }) => samples.map(({ id }) => id));
    expect([...grouped].sort()).toEqual(textbookCatalogue.map(({ id }) => id).sort());
    expect(
      textbookSampleSections(samples).map(({ section, count, groups }) => [
        section,
        count,
        groups.length,
      ]),
    ).toEqual([
      ["FA", 48, 29],
      ["MA", 46, 21],
    ]);
  }, 30_000);

  it("groups by the section's book, the first chapter without its number or note (UI-20, D1257 ①)", () => {
    const sample = (
      id: string,
      ...references: TextbookSampleDto["references"]
    ): TextbookSampleDto => ({
      id,
      title: "t",
      month: "2026-01",
      kind: "calculator",
      route: "/intangible-assets",
      steps: 0,
      references,
    });
    const accounting = (...chapters: string[]) => ({ book: "《会计》（注册会计师）", chapters });
    const management = (...chapters: string[]) => ({
      book: "《财务成本管理》（注册会计师）",
      chapters,
    });
    const other = { book: "OpenStax", chapters: ["3"] };
    const chapters = (...samples: TextbookSampleDto[]) =>
      textbookSampleGroups(samples).map(({ section, chapter, samples }) => [
        section,
        chapter,
        samples.map(({ id }) => id),
      ]);
    // FA without 《会计》 takes 《财务成本管理》 (as FA-5 does); MA prefers 《财务成本管理》.
    expect(chapters(sample("FA-1", other, management("第二章 财务报表分析")))).toEqual([
      ["FA", "财务报表分析", ["FA-1"]],
    ]);
    expect(
      chapters(sample("MA-1", accounting("第一章 总论"), management("第二十章 全面预算"))),
    ).toEqual([["MA", "全面预算", ["MA-1"]]]);
    // No reference, or no chapter, is null ("Other chapters").
    expect(chapters(sample("FA-1"), sample("FA-2", accounting()))).toEqual([
      ["FA", null, ["FA-1", "FA-2"]],
    ]);
    // Only a leading chapter number and one trailing full-width note go.
    expect(
      chapters(
        sample("FA-1", accounting("第 10 章 预算管理")),
        sample("FA-2", accounting("财务报告（合并财务报表）")),
        sample("FA-3", accounting("产品成本计算：分批法")),
      ),
    ).toEqual([
      ["FA", "预算管理", ["FA-1"]],
      ["FA", "财务报告", ["FA-2"]],
      ["FA", "产品成本计算：分批法", ["FA-3"]],
    ]);
    // Other prefixes follow MA, on their first reference; groups keep first appearance, samples input order.
    expect(
      chapters(
        sample("FG-1", other),
        sample("MA-1", management("本量利分析")),
        sample("FA-1", accounting("存货")),
        sample("FA-2", accounting("收入")),
        sample("FA-3", accounting("第二章 存货（期末计量）")),
      ),
    ).toEqual([
      ["FA", "存货", ["FA-1", "FA-3"]],
      ["FA", "收入", ["FA-2"]],
      ["MA", "本量利分析", ["MA-1"]],
      ["FG", "3", ["FG-1"]],
    ]);
  });

  it("accepts up to 100 samples and refuses 101 (FAMA-45, D1134; UI-20, D1257)", () => {
    // FA-1, MA-1, FA-2, MA-2, …: ids stay within the two-digit pattern.
    const sampleNumbered = (index: number) => ({
      id: `${index % 2 === 0 ? "FA" : "MA"}-${Math.floor(index / 2) + 1}`,
      title: "t",
      month: "2026-01",
      kind: "calculator",
      route: "/intangible-assets",
      steps: 0,
      references: [],
    });
    const parsesWith = (count: number) =>
      textbookCatalogueSchema.safeParse({
        samples: Array.from({ length: count }, (_, index) => sampleNumbered(index)),
        hosts: [],
      }).success;
    expect(parsesWith(100)).toBe(true);
    expect(parsesWith(101)).toBe(false);
  });

  it("serves no sample over 1,024 bytes, the size the 100-sample cap assumes (UI-20, D1257 ④)", async () => {
    const { call } = await startTextbookApiAt();
    const { samples } = textbookCatalogueSchema.parse(await call("GET", "/api/v1/demo/textbook"));
    for (const sample of samples) {
      const bytes = Buffer.byteLength(JSON.stringify(sample), "utf8");
      expect(
        bytes,
        `${sample.id} is ${bytes} B: re-assess the cap under D1257 ④ or shorten the sample first; do not only raise this guard`,
      ).toBeLessThanOrEqual(1024);
    }
  }, 30_000);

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
    ["MA-27", "/management/financial-leverage", "/management/financial", "FAMA-65"],
    ["MA-28", "/management/dividend-policy", "/management/dividend", "FAMA-68"],
    ["MA-29", "/management/funding-need-forecast", "/management/funding", "FAMA-70"],
    ["MA-30", "/management/bond-valuation", "/management/bond", "FAMA-71"],
    ["MA-31", "/management/stock-valuation", "/management/stock", "FAMA-72"],
    ["MA-32", "/management/enterprise-valuation", "/management/enterprise", "FAMA-73"],
    ["MA-33", "/management/product-pricing", "/management/product", "FAMA-76"],
    ["FA-29", "/share-based-payment", "/share", "FAMA-58"],
    ["FA-30", "/debt-restructuring", "/debt", "FAMA-59"],
    ["FA-31", "/nonmonetary-exchange", "/nonmonetary", "FAMA-62"],
    ["FA-32", "/fx-statement-translation", "/fx-statement", "FAMA-63"],
    ["FA-33", "/held-for-sale", "/held", "FAMA-64"],
    ["FA-34", "/subsequent-events", "/subsequent", "FAMA-66"],
    ["FA-35", "/error-correction", "/error", "FAMA-67"],
    ["FA-36", "/accounting-policy-change", "/accounting", "FAMA-69"],
    ["FA-38", "/lessor-lease", "/lessor", "FAMA-75"],
    ["MA-34", "/management/lease-or-buy", "/management/lease", "FAMA-77"],
    ["MA-35", "/management/option-valuation", "/management/option", "FAMA-78"],
    ["FA-39", "/business-combination", "/business", "FAMA-79"],
    ["MA-36", "/management/sustainable-growth", "/management/sustainable", "FAMA-80"],
    ["MA-37", "/management/short-term-financing", "/management/short", "FAMA-81"],
    ["FA-40", "/fair-value-measurement", "/fair", "FAMA-82"],
    ["MA-38", "/management/portfolio-risk", "/management/portfolio", "FAMA-83"],
    ["FA-41", "/defined-benefit-plan", "/defined", "FAMA-84"],
    ["MA-39", "/management/convertible-bond", "/management/convertible", "FAMA-85"],
    ["FA-42", "/equity-method-transition", "/equity", "FAMA-86"],
    ["MA-40", "/management/project-sensitivity", "/management/project", "FAMA-87"],
    ["FA-43", "/sale-leaseback", "/sale", "FAMA-88"],
    ["MA-41", "/management/managerial-statement-analysis", "/management/managerial", "FAMA-89"],
    ["FA-44", "/variable-consideration", "/variable", "FAMA-90"],
    ["MA-42", "/management/working-capital-financing", "/management/working", "FAMA-91"],
    ["FA-45", "/customer-loyalty-points", "/customer", "FAMA-92"],
    ["MA-43", "/management/safety-stock", "/management/safety", "FAMA-93"],
    ["FA-46", "/sales-with-right-of-return", "/sales", "FAMA-94"],
    ["FA-47", "/contract-costs", "/contract", "FAMA-96"],
    ["MA-44", "/management/gradual-supply", "/management/gradual", "FAMA-95"],
    ["MA-45", "/management/unequal-life-projects", "/management/unequal", "FAMA-97"],
    ["FA-48", "/significant-financing", "/significant", "FAMA-98"],
    ["MA-46", "/management/capital-structure", "/management/capital", "FAMA-99"],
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
