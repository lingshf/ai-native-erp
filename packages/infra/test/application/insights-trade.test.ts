// AI-05 (D839): the home list's trade categories — overdue receivables and payables per currency
// with their top items (parity with the trade report's overdue buckets), zero-cost stock and the
// net foreign-currency exposure — on the EUR ledger with USD items. Reads only.
import { expect, it } from "vitest";
import { InsightsService } from "@erp/core/application";
import { snapshotCompanyDb } from "../support/company-db-snapshot.ts";
import { expectInsightsParity } from "../support/insights-oracle.ts";
import { useInventoryLedger } from "../support/inventory-ledger.ts";
import {
  company,
  fxInvoice,
  fxLine,
  fxSteps,
  seedFxTradeTemplate,
} from "../support/fx-trade-fixture.ts";

const env = useInventoryLedger("erp-insights-trade", seedFxTradeTemplate);
const { postFx } = fxSteps(env);
const read = (month: string) => new InsightsService(env.store).read({ company, month });
const post = async (command: ReturnType<typeof fxInvoice>) =>
  (await postFx(command)).receipt.documentId;
const purchase = (day: string, currency: string, price: string, product = "RENT") =>
  fxInvoice(day, [fxLine("L1", product, price, "V20")], { currency });
const sale = (day: string, currency: string, quantity: string) =>
  fxInvoice(day, [fxLine("L1", "CONSULT", "100.00", "V20", { quantity })], {
    side: "AR",
    party: "C1",
    currency,
  });
const overdueMinor = (total: Record<string, number>) =>
  total.overdue1_30 + total.overdue31_60 + total.overdue61_90 + total.overdue91Plus;

it("lists overdue items per side and currency with their top rows, as the trade report ages them", async () => {
  const late = await post(sale("2026-07-01", "EUR", "2"));
  const later = await post(sale("2026-07-20", "EUR", "1"));
  await post(sale("2026-09-25", "EUR", "5"));
  const usd = await post(sale("2026-07-01", "USD", "1"));
  const payable = await post(purchase("2026-07-01", "EUR", "50.00"));
  const before = snapshotCompanyDb(env.ledger.filename);
  const { items } = await read("2026-09");
  expect(snapshotCompanyDb(env.ledger.filename)).toEqual(before);
  const trade = (side: string) => `/trade-reports?company=${company}&month=2026-09&side=${side}`;
  const row = (documentId: string, dueDate: string, amount: string, side = "AR") => ({
    documentId,
    number: expect.any(String),
    party: side === "AR" ? "C1" : "V1",
    dueDate,
    amount,
    href: `${trade(side)}&item=${documentId}`,
  });
  expect(items.filter((item) => item.category.startsWith("overdue"))).toEqual([
    {
      id: "overdueReceivables:EUR",
      category: "overdueReceivables",
      count: 2,
      amount: "360.00",
      currency: "EUR",
      href: trade("AR"),
      top: [row(late, "2026-07-31", "240.00"), row(later, "2026-08-19", "120.00")],
    },
    {
      id: "overdueReceivables:USD",
      category: "overdueReceivables",
      count: 1,
      amount: "120.00",
      currency: "USD",
      href: trade("AR"),
      top: [row(usd, "2026-07-31", "120.00")],
    },
    {
      id: "overduePayables:EUR",
      category: "overduePayables",
      count: 1,
      amount: "60.00",
      currency: "EUR",
      href: trade("AP"),
      top: [row(payable, "2026-07-31", "60.00", "AP")],
    },
  ]);
  for (const side of ["AR", "AP"] as const) {
    const report = await env.ledger.service.report(company, { limit: 50, month: "2026-09", side });
    const category = side === "AR" ? "overdueReceivables" : "overduePayables";
    for (const total of report.totals) {
      const item = items.find((entry) => entry.id === `${category}:${total.currency}`);
      const minor = overdueMinor(total as unknown as Record<string, number>);
      expect(item ? Math.round(Number(item.amount) * 100) : 0, `${side} ${total.currency}`).toBe(
        minor,
      );
    }
  }
});

it("keeps the top five by earliest due date, then the largest balance", async () => {
  const ids: string[] = [];
  for (const [day, quantity] of [
    ["2026-07-05", "1"],
    ["2026-07-01", "1"],
    ["2026-07-01", "3"],
    ["2026-07-10", "1"],
    ["2026-07-02", "1"],
    ["2026-07-03", "1"],
  ] as const)
    ids.push(await post(sale(day, "EUR", quantity)));
  const [item] = (await read("2026-09")).items;
  expect(item?.count).toBe(6);
  expect(item?.top?.map((row) => row.documentId)).toEqual([ids[2], ids[1], ids[4], ids[5], ids[0]]);
  expect(await expectInsightsParity(env.ledger.filename)).toBeGreaterThan(0);
});

it("counts zero-cost stock products and nets foreign open items as AR less AP", async () => {
  // A whole invoice may not total zero; the zero-cost stock line rides with a priced one.
  await post(
    fxInvoice(
      "2026-07-01",
      [
        fxLine("L1", "BOLT", "0.00", "V20", { quantity: "5" }),
        fxLine("L2", "RENT", "10.00", "V20"),
      ],
      { currency: "EUR" },
    ),
  );
  await post(purchase("2026-07-01", "EUR", "10.00", "NUT"));
  await post(sale("2026-07-01", "USD", "1"));
  await post(purchase("2026-07-01", "USD", "200.00"));
  await post(purchase("2026-07-01", "JPY", "30000"));
  const { items } = await read("2026-07");
  const shown = ["zeroCostStock", "fxExposure"];
  expect(items.filter((item) => shown.includes(item.category))).toEqual([
    {
      id: "zeroCostStock",
      category: "zeroCostStock",
      count: 1,
      href: `/inventory?company=${company}`,
    },
    {
      id: "fxExposure:JPY",
      category: "fxExposure",
      count: 1,
      amount: "-36000",
      currency: "JPY",
      href: `/trade-reports?company=${company}&month=2026-07`,
    },
    {
      id: "fxExposure:USD",
      category: "fxExposure",
      count: 2,
      amount: "-120.00",
      currency: "USD",
      href: `/trade-reports?company=${company}&month=2026-07`,
    },
  ]);
  expect(await expectInsightsParity(env.ledger.filename)).toBeGreaterThan(0);
  expect(await expectInsightsParity(env.ledger.filename)).toBeGreaterThan(0);
});
