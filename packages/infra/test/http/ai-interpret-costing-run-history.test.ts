import { expect, it, vi } from "vitest";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo } from "../support/company-db-snapshot.ts";
import { costingAiBody, useCostingAi } from "../support/costing-posting-ai.ts";
import { activityRequest } from "../support/costing-posting-activity.ts";
import {
  costingAccounts,
  costingRequest,
  processRequest,
} from "../support/costing-posting-ledger.ts";
import { costingRunSteps, runBody } from "../support/costing-run-ai.ts";

// AI-22 `costingRun` (D1067) AC2 for all three sources and AC3: a recorded run stays readable after its
// period closes or an account it used is retired, while `costingPosting` then refuses the same inputs.
const start = useCostingAi();
type Started = Awaited<ReturnType<typeof start>>;

/** Counts how often the repository given to `store.read` work is asked for each of `names`. */
function countRepoReads(
  store: { read(work: (repo: object) => unknown): unknown },
  names: string[],
) {
  const counts = Object.fromEntries(names.map((name) => [name, 0]));
  const read = store.read.bind(store);
  const counted = (repo: object) =>
    new Proxy(repo, {
      get(target, key, receiver) {
        if (typeof key === "string" && key in counts) counts[key] = (counts[key] ?? 0) + 1;
        return Reflect.get(target, key, receiver);
      },
    });
  vi.spyOn(store, "read").mockImplementation((work) => read((repo) => work(counted(repo))));
  return counts;
}

/** The context this request alone sent: it must be answered with exactly one new adapter call. */
async function sentFor({ target, adapter }: Started, body: object) {
  const before = adapter.calls.length;
  expect((await askInterpret(target, body)).status).toBe("answer");
  expect(adapter.calls).toHaveLength(before + 1);
  return adapter.calls[before]?.context as Record<string, unknown>;
}

/** Interprets `request` as a preview, posts it, and returns the run id with both contexts. */
async function postedRun(started: Started, request: object) {
  const preview = await sentFor(started, costingAiBody(request));
  const runId = await costingRunSteps(started.target).post(request);
  return { runId, preview, run: await sentFor(started, runBody(runId)) };
}

const sources = {
  jobCosting: costingRequest,
  processCosting: processRequest,
  activityCosting: activityRequest,
};
for (const [sourceType, request] of Object.entries(sources))
  it(`AC2 ${sourceType}: the run context is the costingPosting context plus reversed`, async () => {
    const { preview, run } = await postedRun(await start(), request());
    expect(preview).toMatchObject({ sourceType });
    expect(Object.keys(run)).toEqual([...Object.keys(preview), "reversed"]);
    expect(run).toStrictEqual({ ...preview, scope: "costingRun", reversed: false });
  });

it("reads the run once per interpretation (performance: one costingRunDetail)", async () => {
  const started = await start();
  const runId = await costingRunSteps(started.target).post(costingRequest());
  const reads = countRepoReads(started.target.store, ["costingPostingRun", "costingPostingLines"]);
  await askInterpret(started.target, runBody(runId));
  expect(reads).toEqual({ costingPostingRun: 1, costingPostingLines: 1 });
});

it("AC3(a): after the run's period closes the context is unchanged", async () => {
  const started = await start();
  const steps = costingRunSteps(started.target);
  const { runId, run } = await postedRun(started, costingRequest());
  await steps.closeRunMonth();
  expect(await sentFor(started, runBody(runId))).toStrictEqual(run);
});

it("AC3(b)(c): a retired account refuses costingPosting, the run still reads, neither writes", async () => {
  const started = await start();
  const { target, adapter } = started;
  const { runId, run } = await postedRun(started, costingRequest());
  await costingRunSteps(target).changeAccount(costingAccounts.labour, { active: false });
  const callsBefore = adapter.calls.length;
  await expectNoWritesTo(target.filename, async () => {
    const refused = await target.send("interpret", costingAiBody(costingRequest()));
    expect(refused.status).toBe(200);
    const body = await refused.json();
    expect(body).toMatchObject({ status: "invalid" });
    expect(body.issues).toContainEqual(expect.objectContaining({ code: "account_inactive" }));
    expect(adapter.calls.length).toBe(callsBefore);
    const after = await sentFor(started, runBody(runId));
    expect(Object.keys(after)).toEqual(Object.keys(run));
    expect(after).toStrictEqual(run);
  });
});
