import { afterEach, beforeEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import {
  snapshotCompanyDb,
  trackSqliteConnections,
  writesBetween,
} from "../support/company-db-snapshot.ts";
import {
  askIntent,
  intentBody,
  postJson,
  recordingPort,
  type IntentFixture,
} from "../support/ai-intent.ts";
import {
  COUNTS_ROUTE,
  countFixture,
  countSubmission,
  scripted,
} from "../support/ai-intent-count.ts";

// AI-11 AC1/AC2/AC6 (D881): count candidates against the hand-computed fixture (books on
// 2026-01-31: P 10, Q 4). The constants are written by hand, never derived from a preview.
let tracker: ReturnType<typeof trackSqliteConnections>;
let fixture: IntentFixture | undefined;
beforeEach(() => {
  tracker = trackSqliteConnections();
});
afterEach(async () => {
  await fixture?.close();
  fixture = undefined;
  tracker.stop();
});

const units = (count: number) => count * 1_000_000;
const row = (product: string, book: number, counted: number) => ({
  product,
  bookQuantityMicros: units(book),
  countedQuantityMicros: units(counted),
  differenceMicros: units(counted - book),
  needsSurplusCost: counted > book,
});

it("counts P at 8 over the demo adapter: one shortage of 2, the same payload, no write (AC1/AC2/AC6)", async () => {
  const recorded = recordingPort(new DemoAiAdapter());
  fixture = await countFixture(recorded.port, "demo");
  const a = snapshotCompanyDb(fixture.filename);
  const result = await askIntent(fixture, intentBody("盘点：P 实盘 8 件"));
  expect(writesBetween(a, snapshotCompanyDb(fixture.filename)), "the intent wrote").toEqual({
    contentChanged: false,
    connectionsWithChanges: 0,
  });
  expect(result).toMatchObject({
    status: "candidate",
    kind: "count",
    target: { page: "inventoryCounts" },
    draft: { countDate: "2026-01-31", lines: [{ product: "P", countedQuantity: "8" }] },
    preview: { lines: [row("P", 10, 8)], shortageLines: 1, surplusLines: 0 },
  });
  // AC1: the payload keeps the AI-02 shape; the count adds no context field, only products.
  const [call] = recorded.calls;
  expect(Object.keys(call?.context ?? {}).sort()).toEqual(
    [
      "accounts",
      "company",
      "currencies",
      "dimensions",
      "parties",
      "period",
      "products",
      "taxCodes",
    ].sort(),
  );
  expect(call?.context.period).toEqual({ month: "2026-01", date: "2026-01-01" });
  expect(call?.context.products.map((product) => [product.code, product.type])).toEqual([
    ["P", "stock"],
    ["Q", "stock"],
    ["SVC", "service"],
  ]);
}, 60_000);

it("counts P 8 and Q 6: a shortage and a surplus needing its cost; strict submit keeps them (AC2)", async () => {
  const lines = [
    { product: "P", countedQuantity: "8" },
    { product: "Q", countedQuantity: "6" },
  ];
  fixture = await countFixture(
    scripted({ kind: "count", lines, explanation: "按实盘数" }),
    "copilot",
  );
  const result = await askIntent(fixture, intentBody("盘点 P 8 件，Q 6 件"));
  if (result.status !== "candidate" || result.kind !== "count")
    throw new Error(JSON.stringify(result));
  expect(result.draft).toEqual({ countDate: "2026-01-31", lines });
  expect(result.preview).toEqual({
    lines: [row("P", 10, 8), row("Q", 4, 6)],
    shortageLines: 1,
    surplusLines: 1,
  });

  // Positive control: the exact draft, completed only with company, id and note, submits as is.
  const body = countSubmission(result.draft);
  const response = await postJson(fixture, COUNTS_ROUTE, body);
  expect(response.status, await response.clone().text()).toBe(201);
  const saved = await fixture.inventoryCounts.lines("AI", body.countId, {
    onlyDifferences: false,
    limit: 50,
  });
  expect(
    saved.items.map(({ product, bookQuantityMicros, countedQuantityMicros }) => ({
      product,
      bookQuantityMicros,
      countedQuantityMicros,
    })),
  ).toEqual(
    result.preview.lines.map(({ product, bookQuantityMicros, countedQuantityMicros }) => ({
      product,
      bookQuantityMicros,
      countedQuantityMicros,
    })),
  );
}, 60_000);
