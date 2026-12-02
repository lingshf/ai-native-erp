// FAMA-05 (D859) test support: sets up a merchandising sample company and runs its trade steps
// through the public HTTP API only; the steps themselves run in textbook-trade-steps.ts.
import type { TradeCycleScenario } from "@erp/core/textbook";
import { type Body, type Call, postStep } from "./textbook-http.ts";

/** Creates `code` with the sample's settings and accounts, its month opened for trade and tax. */
async function createTradeCompany(call: Call, code: string, sample: TradeCycleScenario) {
  const { month, ...settings } = sample.company;
  await call("POST", "/api/v1/companies", { code, ...settings });
  for (const { controlModule, ...account } of sample.accounts)
    await call("POST", "/api/v1/accounts", {
      company: code,
      revision: 0,
      ...account,
      controlModule,
      purpose: controlModule ? "control" : "general",
      manualAllowed: !controlModule,
      active: true,
    });
  const periods = await call("GET", `/api/v1/periods?company=${code}`);
  const { revision } = periods.items.find((period: Body) => period.month === month);
  await call("PUT", "/api/v1/periods", {
    company: code,
    month,
    revision,
    status: "open",
    reason: "Teaching sample trade month",
    confirmed: true,
    modules: ["trade", "tax"],
  });
}

/** The sample's trade master records in save order: terms, tax code, profiles, parties, product. */
function tradeMasters(sample: TradeCycleScenario) {
  const map = sample.accountMap;
  const tax = sample.taxCode.code;
  const window = { from: `${sample.company.year}-01-01`, to: `${sample.company.year}-12-31` };
  const record = (kind: string, code: string, data: object) => ({
    kind,
    code,
    data: { name: code, ...window, ...data },
  });
  const profile = (code: string, side: "AP" | "AR", control: string, advance: string) =>
    record("tradeProfile", code, {
      side,
      controlAccount: control,
      advanceAccount: advance,
      cashAccount: map.银行存款,
      discountAccount: map.主营业务收入,
    });
  const { product } = sample;
  return [
    record("tradeTerms", "N30", {
      dueDays: sample.dueDays,
      discountDays: 0,
      discountPercent: "0",
      allowPartialDiscount: false,
    }),
    record("taxCode", tax, {
      mode: "ordinary",
      deductiblePercent: "100",
      inputAccount: map.应交税费_进项税额,
      outputAccount: map.应交税费_销项税额,
      rates: [{ id: "R1", ...window, ratePercent: sample.taxCode.ratePercent }],
    }),
    profile("PAY", "AP", map.应付账款, map.预付账款),
    profile("REC", "AR", map.应收账款, map.预收账款),
    ...sample.parties.map(({ code, name, side }) =>
      record("tradeParty", code, {
        name,
        role: side === "AP" ? "vendor" : "customer",
        apProfile: side === "AP" ? "PAY" : null,
        arProfile: side === "AR" ? "REC" : null,
        terms: "N30",
        allowedTaxCodes: [tax],
        defaultDimensions: {},
      }),
    ),
    record("tradeProduct", product.code, {
      name: product.name,
      type: "stock",
      expenseAccount: null,
      revenueAccount: map.主营业务收入,
      inventoryAccount: map.库存商品,
      cogsAccount: map.主营业务成本,
      shrinkageAccount: map.主营业务成本,
      overageAccount: map.主营业务收入,
      allowedTaxCodes: [tax],
      defaultDimensions: {},
    }),
  ];
}

/** Creates `code` as the sample's company with its trade master data and posts the opening. */
export async function setupTradeCompany(call: Call, code: string, sample: TradeCycleScenario) {
  await createTradeCompany(call, code, sample);
  for (const { kind, ...record } of tradeMasters(sample))
    await call("POST", `/api/v1/trade/${kind}`, {
      company: code,
      kind,
      active: true,
      expectedRevision: 0,
      ...record,
    });
  await postStep(call, code, sample.opening);
}
