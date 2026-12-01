// FX-05 acceptance 4 (FX-AC-4, §4.3): a rate version recorded between preview and confirm is
// stale, the rate field is required exactly on foreign confirms, and an exact replay returns the
// first receipt while a changed rate is an idempotency conflict.
import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { useInventoryLedger } from "./support/inventory-ledger.ts";
import {
  company,
  fxInvoice,
  fxLine,
  fxSteps,
  seedFxTradeTemplate,
} from "./support/fx-trade-fixture.ts";

const env = useInventoryLedger("erp-fx05-confirm", seedFxTradeTemplate);
const { ledger } = env;
const { addRate, allCounts, postFx, confirmFx, rows } = fxSteps(env);
const fxError = (reason: string, params: object) => expect.objectContaining({ reason, params });
const sale = (day: string) =>
  fxInvoice(day, [fxLine("L1", "CONSULT", "1000.00", "V20")], { side: "AR", party: "C1" });

describe("FX-05 confirm (§4.3)", () => {
  const correction = {
    type: "spot",
    currency: "USD",
    validFrom: "2026-07-01",
    rate: "0.92",
    factor: 1,
  } as const;

  it("rejects a stale rate and posts on the new preview", async () => {
    const command = sale("2026-07-03");
    const stale = await ledger.service.preview(command);
    await addRate(correction);
    const before = await allCounts();
    await expect(confirmFx(command, stale)).rejects.toEqual(
      fxError("FX_RATE_STALE", { currency: "USD", date: "2026-07-03" }),
    );
    expect(await allCounts()).toEqual(before);
    const fresh = await ledger.service.preview(command);
    expect((await confirmFx(command, fresh)).fx?.rate.version).toBe(2);
  });

  it("requires rate on foreign confirms and refuses it on accounting-currency ones", async () => {
    const foreign = sale("2026-07-03");
    const preview = await ledger.service.preview(foreign);
    const envelope = {
      command: foreign,
      fingerprint: preview.fingerprint,
      idempotencyKey: randomUUID(),
      confirmation: "POST" as const,
    };
    const invalid = expect.objectContaining({ code: "INVALID_INPUT" });
    await expect(ledger.service.confirm(envelope)).rejects.toEqual(invalid);
    const eur = { ...foreign, documentId: randomUUID(), currency: "EUR" };
    const eurPreview = await ledger.service.preview(eur);
    await expect(
      ledger.service.confirm({
        ...envelope,
        command: eur,
        fingerprint: eurPreview.fingerprint,
        rate: { validFrom: "2026-07-01", version: 1 },
      }),
    ).rejects.toEqual(invalid);
  });

  it("replays the exact confirm after a new version and rejects a changed rate as an idempotency conflict", async () => {
    const command = sale("2026-07-03");
    const { preview, receipt, key } = await postFx(command);
    await addRate(correction);
    const before = await allCounts();
    expect(JSON.stringify(await confirmFx(command, preview, key))).toBe(JSON.stringify(receipt));
    const changed = ledger.service.confirm({
      command,
      fingerprint: preview.fingerprint,
      idempotencyKey: key,
      confirmation: "POST",
      rate: { validFrom: "2026-07-01", version: 2 },
    });
    await expect(changed).rejects.toEqual(
      expect.objectContaining({
        issue: expect.objectContaining({ path: "idempotencyKey", rule: "idempotency" }),
      }),
    );
    expect(await allCounts()).toEqual(before);
    const reread = await ledger.service.detail(company, command.documentId);
    expect(reread.document.fx).toEqual(receipt.fx);
    expect(
      await rows(
        "SELECT valid_from,version FROM fx_item_amounts WHERE item_id=?",
        command.documentId,
      ),
    ).toEqual([{ valid_from: "2026-07-01", version: 1 }]);
    expect((await postFx(sale("2026-07-03"))).receipt.fx?.rate.version).toBe(2);
  });
});
