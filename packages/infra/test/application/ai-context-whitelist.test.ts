import { afterEach, beforeEach, expect, it } from "vitest";
import { DimensionService, type AiPort } from "@erp/core/application";
import { aiHttpFixture } from "../support/ai-http.ts";

type Context = Parameters<AiPort["complete"]>[0]["context"];
let fixture: Awaited<ReturnType<typeof aiHttpFixture>>;
const seen: { mode: string; context: Context }[] = [];
beforeEach(async () => {
  seen.length = 0;
  fixture = await aiHttpFixture({
    complete: async ({ mode, context }) => {
      seen.push({ mode, context });
      return "Synthetic answer";
    },
  });
  const dimensions = new DimensionService(fixture.store);
  const common = { revision: 0, active: true, from: "2026-01-01", to: "2026-12-31" };
  await dimensions.save("AI", { ...common, kind: "dimension", code: "DEPT", name: "Department" });
  await dimensions.save("AI", {
    ...common,
    kind: "value",
    dimension: "DEPT",
    code: "OPS",
    name: "Operations",
  });
});
afterEach(() => fixture.close());

/** Every key path the adapter receives; array items share one `[]` segment. */
function keyPaths(value: unknown, prefix = ""): string[] {
  if (Array.isArray(value))
    return [...new Set(value.flatMap((item) => keyPaths(item, `${prefix}[]`)))];
  if (value === null || typeof value !== "object") return [prefix];
  return Object.entries(value).flatMap(([key, child]) =>
    keyPaths(child, prefix ? `${prefix}.${key}` : key),
  );
}

// docs/ai-assistant.md §2.1 rows 1-2 (design/ai-assistant-facts.md F15): nothing else may leave.
const draftKeys = [
  "company.code",
  "company.currency",
  "company.scale",
  "company.closeMode",
  "period.month",
  "period.status",
  "period.revision",
  "snapshot.watermark",
  "snapshot.accountRevision",
  ...[
    "code",
    "name",
    "category",
    "reportGroup",
    "normalSide",
    "purpose",
    "manualAllowed",
    "active",
    "contraOf",
  ].map((key) => `accounts[].${key}`),
];

it("sends draft exactly the whitelisted keys, dimensions included", async () => {
  expect((await fixture.send("draft")).status).toBe(200);
  const [call] = seen;
  expect(call?.mode).toBe("draft");
  const paths = keyPaths(call?.context);
  expect(paths.filter((path) => !path.startsWith("dimensions"))).toEqual(draftKeys);
  expect(paths.filter((path) => path.startsWith("dimensions"))).toMatchInlineSnapshot(`
    [
      "dimensions[].revision",
      "dimensions[].active",
      "dimensions[].from",
      "dimensions[].to",
      "dimensions[].kind",
      "dimensions[].code",
      "dimensions[].name",
      "dimensions[].dimension",
    ]
  `);
});

it("adds only the adjusted report and closing counts for explain", async () => {
  expect((await fixture.send("explain")).status).toBe(200);
  const [call] = seen;
  expect(call?.mode).toBe("explain");
  const paths = keyPaths(call?.context);
  expect(paths.filter((path) => !/^(dimensions|report\.|closing\.)/.test(path))).toEqual(draftKeys);
  const extra = paths.filter((path) => !draftKeys.includes(path) && !path.startsWith("dimensions"));
  expect(extra.filter((path) => !path.startsWith("report."))).toEqual([
    "closing.drafts",
    "closing.queue",
    "closing.priorPeriods",
  ]);
  expect(extra.filter((path) => path.startsWith("report."))).toMatchInlineSnapshot(`
    [
      "report.company",
      "report.month",
      "report.currency",
      "report.scale",
      "report.stage",
      "report.basis",
      "report.trial.rows[].code",
      "report.trial.rows[].name",
      "report.trial.rows[].category",
      "report.trial.rows[].reportGroup",
      "report.trial.rows[].normalSide",
      "report.trial.rows[].purpose",
      "report.trial.rows[].controlModule",
      "report.trial.rows[].contraOf",
      "report.trial.rows[].manualAllowed",
      "report.trial.rows[].active",
      "report.trial.rows[].revision",
      "report.trial.rows[].builtin",
      "report.trial.rows[].opening",
      "report.trial.rows[].debit",
      "report.trial.rows[].credit",
      "report.trial.rows[].closing",
      "report.trial.rows[].yearNet",
      "report.trial.rows[].incomeNet",
      "report.trial.rows[].normalBalance",
      "report.trial.rows[].abnormal",
      "report.trial.debit",
      "report.trial.credit",
      "report.groups[].reportGroup",
      "report.groups[].category",
      "report.groups[].opening",
      "report.groups[].activity",
      "report.groups[].closing",
      "report.groups[].accounts[]",
      "report.income.month.revenue",
      "report.income.month.expense",
      "report.income.month.profit",
      "report.income.ytd.revenue",
      "report.income.ytd.expense",
      "report.income.ytd.profit",
      "report.balanceSheet.assets",
      "report.balanceSheet.liabilities",
      "report.balanceSheet.capitalAndRetained",
      "report.balanceSheet.currentEarnings",
      "report.balanceSheet.equity",
      "report.equitySummary.opening",
      "report.equitySummary.movements",
      "report.equitySummary.profit",
      "report.equitySummary.closing",
      "report.reconciliation.checks[].id",
      "report.reconciliation.checks[].left",
      "report.reconciliation.checks[].right",
      "report.reconciliation.checks[].difference",
      "report.reconciliation.checks[].pass",
      "report.reconciliation.allPass",
    ]
  `);
});
