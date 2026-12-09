import { expect, it } from "vitest";
import { askInterpret } from "../support/ai-interpret.ts";
import {
  businessEventHarness,
  cashEvent,
  eventBody,
  rule,
  secrets,
  sentContext,
} from "../support/ai-interpret-business-event.ts";

// AI-26 (D1092) AC 2, 3 and 8: the stored match survives later rule changes while account names
// are current; the chosen rule is the last, never less specific candidate; a planned but unposted
// event never claims a general ledger entry.
const start = businessEventHarness();
const rank = { all: 0, group: 1, exact: 2 } as const;

it("keeps the stored rule revision and account after the rule changes, with the account's current name", async () => {
  const { target, adapter, accept, events, renameAccount } = await start();
  const { event } = await accept(cashEvent());
  const exact = rule(secrets.rules[2], "offset", "4000", true);
  await events.saveRule("AI", { ...exact, revision: 1 });
  await renameAccount("4100", "咨询服务收入");
  await askInterpret(target, eventBody(event.id));
  const offset = sentContext(adapter).matches[1];
  expect(offset).toMatchObject({
    ruleRevision: 1,
    account: { code: "4100", name: "咨询服务收入" },
  });
  expect(sentContext(adapter).journals[0].accounts.map(({ code, name }) => [code, name])).toEqual([
    ["1000", "现金 / Cash"],
    ["4100", "咨询服务收入"],
  ]);
});

it("chooses the last candidate, not less specific than any other, with one or several candidates", async () => {
  const { target, adapter, accept } = await start();
  for (const [party, counts] of [
    [secrets.party, [1, 2]],
    [null, [1, 1]],
  ] as const) {
    const { event } = await accept(cashEvent(party));
    await askInterpret(target, eventBody(event.id));
    const { matches } = sentContext(adapter);
    expect(matches.map(({ candidates }) => candidates.length)).toEqual(counts);
    for (const { candidates, chosen } of matches) {
      const last = candidates[candidates.length - 1];
      expect(chosen).toEqual({ objectScope: last.objectScope, partyScope: last.partyScope });
      for (const other of candidates) {
        expect(rank[other.objectScope]).toBeLessThanOrEqual(rank[chosen.objectScope]);
        expect(rank[other.partyScope]).toBeLessThanOrEqual(rank[chosen.partyScope]);
      }
    }
  }
});

it("says a pending, failed or withdrawn plan is planned only: hasGl false, no posted claim", async () => {
  const { target, adapter, enqueue, events, renameAccount } = await start();
  const pending = await enqueue();
  const failed = await enqueue();
  await renameAccount("1000", "库存现金");
  await expect(
    events.transfer("AI", failed.event.id, failed.preview.fingerprint, "TRANSFER"),
  ).rejects.toMatchObject({ issue: { rule: "stale" } });
  const withdrawn = await enqueue();
  await events.withdraw("AI", withdrawn.event.id, `${secrets.memo} reason`, "WITHDRAW");
  for (const [result, status, said] of [
    [pending, "pending", "尚未过账"],
    [failed, "failed", "转账失败"],
    [withdrawn, "withdrawn", "已撤回"],
  ] as const) {
    const answer = await askInterpret(target, eventBody(result.event.id));
    expect(sentContext(adapter)).toMatchObject({ status, postedJournalCount: 0, hasGl: false });
    expect(sentContext(adapter).journals).toHaveLength(1);
    expect(JSON.stringify(sentContext(adapter))).not.toMatch(/SECRET|stale/);
    if (answer.status !== "answer") throw new Error(answer.status);
    expect(answer.text).toContain(`计划了 1 张分录，${said}`);
    for (const claim of ["已生成", "已冲回"]) expect(answer.text).not.toContain(claim);
  }
});
