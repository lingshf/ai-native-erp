import { afterEach, beforeEach, expect, it } from "vitest";
import { DimensionService, type AiPort } from "@erp/core/application";
import { aiHttpFixture, aiInput } from "../support/ai-http.ts";

let fixture: Awaited<ReturnType<typeof aiHttpFixture>>;
const seen: Parameters<AiPort["complete"]>[0][] = [];
beforeEach(async () => {
  seen.length = 0;
  fixture = await aiHttpFixture({
    complete: async (input) => {
      seen.push(structuredClone(input));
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

/** Every key path the adapter receives; array items share one `[]` segment and empty containers stay visible. */
function keyPaths(value: unknown, prefix = ""): string[] {
  if (Array.isArray(value))
    return value.length === 0
      ? [`${prefix}[]`]
      : [...new Set(value.flatMap((item) => keyPaths(item, `${prefix}[]`)))];
  if (value === null || typeof value !== "object") return [prefix];
  const entries = Object.entries(value);
  if (entries.length === 0) return [`${prefix}{}`];
  return entries.flatMap(([key, child]) => keyPaths(child, prefix ? `${prefix}.${key}` : key));
}

/** One request per mode with a padded prompt; returns the context key paths after checking the envelope. */
async function adapterContext(mode: "draft" | "explain") {
  const response = await fixture.send(mode, { ...aiInput, prompt: `  ${aiInput.prompt}\n` });
  expect(response.status).toBe(200);
  expect(seen).toHaveLength(1);
  const [call] = seen;
  expect(Object.keys(call ?? {})).toEqual(["mode", "prompt", "context"]);
  expect(call?.mode).toBe(mode);
  expect(call?.prompt).toBe(aiInput.prompt);
  return keyPaths(call?.context);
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
  "period.modules[]",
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

const dimensionKeys = ["revision", "active", "from", "to", "kind", "code", "name", "dimension"].map(
  (key) => `dimensions[].${key}`,
);

it("sends draft exactly the trimmed prompt and the whitelisted context, dimensions included", async () => {
  expect(await adapterContext("draft")).toEqual([...draftKeys, ...dimensionKeys]);
});

it("adds only the adjusted report and closing counts for explain", async () => {
  const paths = await adapterContext("explain");
  const shared = [...draftKeys, ...dimensionKeys];
  expect(paths.slice(0, shared.length)).toEqual(shared);
  expect(paths.slice(shared.length)).toMatchInlineSnapshot(`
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
      "report.contraGroups[]",
      "report.reconciliation.checks[].id",
      "report.reconciliation.checks[].left",
      "report.reconciliation.checks[].right",
      "report.reconciliation.checks[].difference",
      "report.reconciliation.checks[].pass",
      "report.reconciliation.allPass",
      "closing.drafts",
      "closing.queue",
      "closing.priorPeriods",
    ]
  `);
});
