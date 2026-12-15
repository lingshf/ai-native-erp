// FG32-B AC6: each accrual write is one transaction — a failure at its last step, the
// `accrual_settlements` insert, leaves no journal, seal, receipt or reserve change behind; and a
// confirm whose path moved after its preview is refused as stale.
import { describe, expect, it } from "vitest";
import type { AccrualPreviewResult } from "@erp/core/contracts/accrual";
import {
  accrualCounts,
  accrualHttp,
  accrualRequest,
  accrualServices,
  periodHttp,
  useAccrualLedger,
} from "../support/accrual-http.ts";
import { idCounter } from "../support/deferral-schedule-http.ts";
import { type Call, expectFxError, overServices } from "../support/fx-worker-api.ts";

const env = useAccrualLedger("erp-fg32b-atomicity");
const key = idCounter(600);
const counts = () => accrualCounts(env.ledger.filename);
const failing = () => accrualServices(env, "settlements");
/** Reopening M+1 by maintenance itself changes `periods`. */
const withoutPeriods = ({ periods, ...ledger }: Record<string, unknown>) => ledger;

/** A 2026-01 accrual left pending: 2026-02 is frozen first, so no R is posted with it. */
async function pendingAccrual(call: Call) {
  const frozen = await periodHttp(call).setStatus("2026-02", "frozen");
  expect(frozen.status, JSON.stringify(frozen.body)).toBe(200);
  const id = await accrualHttp(call).created(accrualRequest(), key());
  expect(await accrualHttp(call).detail(id)).toMatchObject({ status: "pending" });
  return id;
}

describe("FG32-B accrual atomicity (AC6)", () => {
  it("a paired create whose settlement insert fails posts neither A nor R", async () => {
    const before = await counts();
    await overServices(failing(), async (call) => {
      const reply = await accrualHttp(call).create(accrualRequest(), key());
      expect(reply.status).toBeGreaterThanOrEqual(500);
    });
    await expect(counts()).resolves.toEqual(before);
  });

  it("a manual reverse or void whose settlement insert fails leaves the accrual pending", async () => {
    let id = "";
    await overServices(accrualServices(env, "reversals"), async (call) => {
      id = await pendingAccrual(call);
      expect((await periodHttp(call).setStatus("2026-02", "open")).status).toBe(200);
    });
    const before = await counts();
    await overServices(failing(), async (call) => {
      const http = accrualHttp(call);
      for (const action of ["reverse", "void"] as const) {
        expect((await http.settle(id, action, key())).status).toBeGreaterThanOrEqual(500);
      }
      expect(await http.detail(id)).toMatchObject({ status: "pending", settlement: null });
    });
    await expect(counts()).resolves.toEqual(before);
  });

  it("an automatic R whose settlement insert fails stays pending and reserved", async () => {
    let id = "";
    await overServices(accrualServices(env), async (call) => {
      id = await pendingAccrual(call);
    });
    const before = await counts();
    await overServices(failing(), async (call) => {
      expect((await periodHttp(call).setStatus("2026-02", "open")).status).toBe(200);
      expect(await accrualHttp(call).detail(id)).toMatchObject({ status: "pending" });
    });
    expect(withoutPeriods(await counts())).toEqual(withoutPeriods(before));
  });

  it("a paired preview confirmed after M+1 froze is refused as stale and writes nothing", async () => {
    await overServices(accrualServices(env), async (call) => {
      const shown = await accrualHttp(call).preview(accrualRequest());
      const result = shown.body as AccrualPreviewResult;
      if (result.status !== "ok") throw new Error(JSON.stringify(result));
      expect(result.preview.path).toBe("paired");
      expect((await periodHttp(call).setStatus("2026-02", "frozen")).status).toBe(200);
      const before = await counts();
      const confirm = {
        ...accrualRequest(),
        commandKey: key(),
        fingerprint: result.preview.fingerprint,
      };
      expectFxError(await call("POST", "/api/v1/companies/A/accruals", confirm), 409, {
        reason: "stale",
      });
      await expect(counts()).resolves.toEqual(before);
    });
  });
});
