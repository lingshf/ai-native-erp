// TAX-06 acceptance 1–4, 8: the credit offset and payable after a statement preview (tax design
// §4 R9, §7) on a real SQLite ledger, against fingerprints, responses and receipt rows that
// confirms on main 4f06490 wrote (`fixtures/tax-06-base.json`).
import { readFileSync } from "node:fs";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { DomainError } from "@erp/core/domain";
import {
  checkedPosition,
  statementOutcome,
} from "../../src/application/tax-settlement-position.ts";
import type { TaxEventView } from "../../src/application/tax-settlement-repository.ts";
import { company, useTaxSettlementApp } from "../../../infra/test/support/tax-settlement-app.ts";
import { type TableRows, insertRows } from "./tax-base-rows.ts";
import {
  type StatementCase,
  outcomeCases,
  safeLimitCase,
  statementRequest,
} from "./tax-statement-cases.ts";

// Files in a worker share one module graph (isolate: false), so an earlier file may already have
// loaded the ledger and storage modules with the real randomUUID. Reloading them before the
// imports lets the mock reach every module; reloading after keeps mocked ones from later files.
const uuids = vi.hoisted(() => {
  vi.resetModules();
  return { next: 0 };
});
afterAll(() => {
  vi.resetModules();
});
vi.mock("node:crypto", async (original) => ({
  ...(await original<typeof import("node:crypto")>()),
  randomUUID: () => `00000000-0000-4000-a000-${(uuids.next++).toString(16).padStart(12, "0")}`,
}));
// The template takes the first ids; each test starts from the same id.
beforeEach(() => {
  uuids.next = 1_000_000;
});

interface BaseConfirm {
  readonly fingerprint: string;
  readonly idempotencyKey: string;
  /** The confirm response as base serialised it. */
  readonly response: string;
  /** The rows the base confirm wrote. */
  readonly rows: TableRows;
}
const fixture = new URL("./fixtures/tax-06-base.json", import.meta.url);
const base = JSON.parse(readFileSync(fixture, "utf8")) as { cases: Record<string, BaseConfirm> };
const recorded = (name: string) => {
  const confirm = base.cases[name];
  if (!confirm) throw new Error(`no base confirm for ${name}`);
  return confirm;
};

const app = useTaxSettlementApp();
const creditTotal = (credits: readonly { remainingMinor: number }[]) =>
  credits.reduce((total, batch) => total + batch.remainingMinor, 0);
async function prepared({ setup, taxPeriod }: StatementCase) {
  await app().configure();
  await setup(app());
  return statementRequest(taxPeriod);
}

describe("statement preview offset and payable", () => {
  it.each(outcomeCases)("$name", async (outcomeCase) => {
    const { fingerprint, response } = recorded(outcomeCase.name);
    const request = await prepared(outcomeCase);
    const before = await app().tax.position(company);
    const preview = await app().tax.previewStatement(request);
    expect(preview).toMatchObject(outcomeCase.expected);
    expect(preview.fingerprint).toBe(fingerprint);
    const confirm = { ...request, fingerprint, idempotencyKey: app().tools.id() };
    const result = JSON.stringify(await app().tax.confirmStatement(confirm));
    expect(result).toBe(response);
    expect(JSON.stringify(await app().tax.confirmStatement(confirm))).toBe(result);
    const after = await app().tax.position(company);
    expect(after.payableMinor).toBe(preview.payableAfterMinor);
    const used = creditTotal(before.credits) - creditTotal(after.credits);
    expect(Math.max(used, 0)).toBe(preview.creditOffsetMinor);
  });
});

describe("a receipt base persisted (AC 4)", () => {
  it.each([...outcomeCases, safeLimitCase])("$name replays as base answered", async (item) => {
    const { fingerprint, idempotencyKey, response, rows } = recorded(item.name);
    const request = await prepared(item);
    insertRows(app().filename, rows);
    const counts = app().rowCounts();
    const replay = await app().tax.confirmStatement({ ...request, fingerprint, idempotencyKey });
    expect(JSON.stringify(replay)).toBe(response);
    expect(app().rowCounts()).toEqual(counts);
  });

  it("confirms a base fingerprint the preview can no longer project", async () => {
    const { fingerprint, idempotencyKey, response } = recorded(safeLimitCase.name);
    const request = await prepared(safeLimitCase);
    await expect(app().tax.previewStatement(request)).rejects.toThrow(new DomainError("OVERFLOW"));
    expect(app().tools.id()).toBe(idempotencyKey);
    const result = await app().tax.confirmStatement({ ...request, fingerprint, idempotencyKey });
    expect(JSON.stringify(result)).toBe(response);
  });
});

describe("statementOutcome", () => {
  const credit = (sequence: number, amountMinor: number) =>
    ({ kind: "statement", sequence, amountMinor, taxPeriod: "2026-07" }) as const;
  const state = (credits: readonly number[]) => {
    const effective = credits.map((amount, index) => credit(index + 1, -amount));
    const position = checkedPosition(effective);

    const events = effective as unknown as TaxEventView[];
    return { settings: null, events, effective: events, position, lastSequence: credits.length };
  };

  it("sums the credits as bigint past the safe integer range", () => {
    const outcome = statementOutcome(state([Number.MAX_SAFE_INTEGER, 2]), "2026-08", 1);
    expect(outcome).toEqual({ creditOffsetMinor: 1, payableAfterMinor: 0 });
  });

  it("reports an offset beyond the safe integer range as overflow", () => {
    const amount = 2 ** 54;
    expect(() => statementOutcome(state([Number.MAX_SAFE_INTEGER, 2]), "2026-08", amount)).toThrow(
      new DomainError("OVERFLOW"),
    );
  });
});
