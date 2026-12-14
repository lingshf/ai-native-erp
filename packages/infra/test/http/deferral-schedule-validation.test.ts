// FG32-A (D1197) AC2 over the HTTP API: every §2 field and §3 account code beside its field, each
// §4 source case (9, 9b–9f) with its quota, and the id and period refusals.
import { describe, expect, it } from "vitest";
import { MasterDataService } from "@erp/core/application";
import type { AccountInput } from "@erp/core/domain";
import type { DeferralScheduleRequest } from "@erp/core/contracts/deferral-schedule";
import {
  deferralHttp,
  idCounter,
  postExtraSource,
  scheduleRequest,
  useDeferralLedger,
} from "../support/deferral-schedule-http.ts";
import { deferralAccounts as acc, twoLines } from "../support/deferral-schedule-seed.ts";
import { correctJournal } from "../support/deferral-source-corrections.ts";
import { type Call, expectFxError, overApi } from "../support/fx-worker-api.ts";

const { env, sources } = useDeferralLedger("erp-fg32a-validation");
/** Command keys for every create in this file; none is ever sent twice. */
const commandKey = idCounter(200);

/** The preview's issues as `path:code`, sorted. */
async function issuesOf(call: Call, request: DeferralScheduleRequest) {
  const shown = await deferralHttp(call, "A").preview(request);
  return shown.status === "invalid" ? shown.issues.map(({ path, code }) => `${path}:${code}`) : [];
}

const general = (code: string, changes: Partial<AccountInput>): AccountInput => ({
  code,
  name: `FG32-A ${code}`,
  category: "ASSET",
  reportGroup: "prepayments",
  normalSide: "DEBIT",
  purpose: "general",
  controlModule: null,
  contraOf: null,
  manualAllowed: true,
  active: true,
  ...changes,
});
/** One account per §3 refusal on the prepaid balance side. */
const refusedAccounts = {
  account_inactive: general("1231", { active: false }),
  account_manual: general("1232", { manualAllowed: false }),
  account_control: general("1233", {
    purpose: "control",
    controlModule: "ASSET",
    manualAllowed: false,
  }),
  account_kind: general("1234", { reportGroup: "otherAssets" }),
} as const;

describe("FG32-A schedule validation (AC2 §2, §3)", () => {
  it("names every field issue at once and the first one in the create refusal", async () => {
    await overApi(env, async (call) => {
      const request = scheduleRequest(sources.A.prepaid, {
        kind: null,
        method: null,
        name: "   ",
        totalMinor: 0,
        startDate: "2026-02-30",
        endDate: "2026-13-01",
      });
      expect(await issuesOf(call, request)).toEqual([
        "kind:kind",
        "method:method",
        "name:name",
        "totalMinor:total",
        "startDate:start_date",
        "endDate:end_date",
      ]);
      const refused = await deferralHttp(call, "A").create(request, commandKey());
      expectFxError(refused, 400, { reason: "kind", path: "kind" });
      const dates = (startDate: string, endDate: string) =>
        issuesOf(call, scheduleRequest(sources.A.prepaid, { startDate, endDate }));
      expect(await dates("2026-03-01", "2026-02-28")).toEqual(["endDate:date_order"]);
      expect(await dates("2026-01-01", "2036-01-01")).toEqual(["endDate:too_many_periods"]);
      expect(await dates("2026-01-01", "2035-12-31")).not.toContain("endDate:too_many_periods");
      expect(
        await issuesOf(call, scheduleRequest(sources.A.prepaid, { name: "x".repeat(81) })),
      ).toEqual(["name:name"]);
    });
  });

  it("refuses each §3 account rule on its own field", async () => {
    const master = new MasterDataService(env.store);
    for (const input of Object.values(refusedAccounts)) await master.saveAccount("A", input, 0);
    await overApi(env, async (call) => {
      const on = (balanceAccount: string, plAccount: string = acc.expense) =>
        issuesOf(call, scheduleRequest(sources.A.prepaid, { balanceAccount, plAccount }));
      expect(await on("9999")).toEqual(["balanceAccount:account_missing"]);
      for (const [code, input] of Object.entries(refusedAccounts))
        expect(await on(input.code)).toEqual([`balanceAccount:${code}`]);
      expect(await on(acc.prepaid, acc.prepaid)).toEqual(["plAccount:account_duplicate"]);
      expect(await on(acc.prepaid, acc.revenue)).toEqual(["plAccount:account_kind"]);
      expect(await on(acc.deferredRevenue, acc.cash)).toEqual([
        "balanceAccount:account_kind",
        "plAccount:account_kind",
      ]);
    });
  });

  it("refuses currency_scale for a company whose currency is not two-place", async () => {
    await new MasterDataService(env.store).createCompany({
      code: "C",
      name: "Company C",
      currency: "JPY",
      scale: 0,
      year: 2026,
      closeMode: "annual",
    });
    await overApi(env, async (call) => {
      const shown = await deferralHttp(call, "C").preview(scheduleRequest(sources.A.prepaid));
      expect(shown).toMatchObject({ status: "invalid", issues: [{ path: "company" }] });
      expect(shown.status === "invalid" && shown.issues[0]?.code).toBe("currency_scale");
    });
  });
});

describe("FG32-A schedule source (AC2 §4)", () => {
  /** Creates schedules of `totals` on `source` in turn; each reply's status or refusal reason. */
  async function createEach(call: Call, source: string, totals: number[], kind = "prepaid") {
    const http = deferralHttp(call, "A");
    const accounts =
      kind === "prepaid"
        ? {}
        : {
            kind: "deferred" as const,
            balanceAccount: acc.deferredRevenue,
            plAccount: acc.revenue,
          };
    const outcomes: (number | string)[] = [];
    for (const totalMinor of totals) {
      const reply = await http.create(
        scheduleRequest(source, { totalMinor, ...accounts }),
        commandKey(),
      );
      outcomes.push(
        reply.status === 201 ? 201 : (reply.body as { params: { reason: string } }).params.reason,
      );
    }
    return outcomes;
  }

  it("runs 用例 9: 1,500.00 of quota is used up exactly", async () => {
    const source = await postExtraSource(env, "A", twoLines(acc.prepaid, acc.cash, "1500.00"));
    await overApi(env, async (call) => {
      expect(await createEach(call, source, [100_000, 50_000, 1])).toEqual([
        201,
        201,
        "source_exceeded",
      ]);
      const shown = await deferralHttp(call, "A").preview(
        scheduleRequest(source, { totalMinor: 1 }),
      );
      expect(shown).toMatchObject({
        status: "invalid",
        source: { netIncreaseMinor: 150_000, quotaMinor: 150_000, availableMinor: 0 },
      });
    });
  });

  it("runs 用例 9b and 9c: the net increase, not the increasing lines, is the quota", async () => {
    const prepaid = await postExtraSource(env, "A", [
      { account: acc.prepaid, debit: "1000.00" },
      { account: acc.prepaid, credit: "900.00" },
      { account: acc.cash, credit: "100.00" },
    ]);
    const deferred = await postExtraSource(env, "A", [
      { account: acc.deferredRevenue, credit: "1000.00" },
      { account: acc.deferredRevenue, debit: "900.00" },
      { account: acc.cash, debit: "100.00" },
    ]);
    await overApi(env, async (call) => {
      const expected = ["source_exceeded", 201, "source_exceeded"];
      expect(await createEach(call, prepaid, [100_000, 10_000, 1])).toEqual(expected);
      expect(await createEach(call, deferred, [100_000, 10_000, 1], "deferred")).toEqual(expected);
    });
  });

  it("runs 用例 9d, 9e and 9f: no net increase is source_account", async () => {
    const netZero = await postExtraSource(env, "A", [
      { account: acc.prepaid, debit: "500.00" },
      { account: acc.prepaid, credit: "500.00" },
    ]);
    const otherAccount = await postExtraSource(
      env,
      "A",
      twoLines(acc.deferredRevenue, acc.cash, "500.00"),
    );
    const nine = await postExtraSource(env, "A", twoLines(acc.prepaid, acc.cash, "1500.00"));
    await overApi(env, async (call) => {
      const [reversal = ""] = await correctJournal(call, "A", "reverse", nine);
      for (const source of [netZero, otherAccount, reversal])
        expect(await createEach(call, source, [100])).toEqual(["source_account"]);
      expect(await createEach(call, nine, [100])).toEqual(["source_reversed"]);
      expect(await createEach(call, "00000000-0000-4000-8000-00000000ffff", [100])).toEqual([
        "source_missing",
      ]);
      expect(await createEach(call, sources.B.prepaid, [100])).toEqual(["source_missing"]);
    });
  });
});

describe("FG32-A schedule ids and periods (§9)", () => {
  it("refuses a malformed id 400, an unknown schedule 404 and a period off the schedule 404", async () => {
    await overApi(env, async (call) => {
      const http = deferralHttp(call, "A");
      const base = "/api/v1/companies/A/deferral-schedules";
      expect((await call("GET", `${base}/not-an-id`)).status).toBe(400);
      expect((await call("GET", `${base}/00000000-0000-4000-8000-00000000eeee`)).status).toBe(404);
      const id = await http.created(scheduleRequest(sources.A.prepaid), commandKey());
      expectFxError(await http.periodPreview(id, "2026-06", "post"), 404, {
        reason: "period_not_found",
      });
    });
  });
});
