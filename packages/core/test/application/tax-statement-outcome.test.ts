// TAX-06 acceptance 1–4, 8: the credit offset and payable after a statement preview (tax design
// §4 R9, §7) on a real SQLite ledger, with fingerprints and receipts as recorded before TAX-06.
import { createHash } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DomainError } from "@erp/core/domain";
import { taxPeriodEnd } from "../../src/application/tax-settlement-journal.ts";
import {
  checkedPosition,
  statementOutcome,
} from "../../src/application/tax-settlement-position.ts";
import type { TaxEventView } from "../../src/application/tax-settlement-repository.ts";
import {
  company,
  otherSettlementAccount,
  useTaxSettlementApp,
} from "../../../infra/test/support/tax-settlement-app.ts";

const uuids = vi.hoisted(() => ({ next: 0 }));
vi.mock("node:crypto", async (original) => ({
  ...(await original<typeof import("node:crypto")>()),
  randomUUID: () => `00000000-0000-4000-a000-${(uuids.next++).toString(16).padStart(12, "0")}`,
}));
// The template takes the first ids; each test continues from the same point.
beforeEach(() => {
  uuids.next = 1_000_000;
});
const app = useTaxSettlementApp();
const digest = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const creditTotal = (credits: readonly { remainingMinor: number }[]) =>
  credits.reduce((total, batch) => total + batch.remainingMinor, 0);

async function settle(taxPeriod: string, sale: number, purchase: number) {
  if (sale) await app().sale(`${taxPeriod}-05`, sale);
  if (purchase) await app().purchase(`${taxPeriod}-06`, purchase);
  return app().settle(taxPeriod, taxPeriodEnd(taxPeriod));
}
/** July settled at 400 payable (§4 example). */
const july = () => settle("2026-07", 1200, 800);

interface Case {
  readonly name: string;
  readonly setup: () => Promise<unknown>;
  readonly taxPeriod: string;
  readonly expected: { readonly creditOffsetMinor: number; readonly payableAfterMinor: number };
}

const cases: Case[] = [
  {
    name: "§4 September uses August's 600 credit and owes 300",
    async setup() {
      await july();
      await app().pay("2026-08-10", 400);
      await settle("2026-08", 300, 900);
      await app().sale("2026-09-05", 1000);
      await app().purchase("2026-09-06", 100);
    },
    taxPeriod: "2026-09",
    expected: { creditOffsetMinor: 600, payableAfterMinor: 300 },
  },
  {
    name: "§4 August correction of 50 adds to the 300 payable",
    async setup() {
      await july();
      await app().pay("2026-08-10", 400);
      await settle("2026-08", 300, 900);
      await settle("2026-09", 1000, 100);
      await app().purchase("2026-08-20", -50);
    },
    taxPeriod: "2026-08",
    expected: { creditOffsetMinor: 0, payableAfterMinor: 350 },
  },
  ...[200, 400, 600].map(
    (credit): Case => ({
      name: `R9 ② −${credit} against 400 payable`,
      setup: async () => {
        await july();
        await app().purchase("2026-08-06", credit);
      },
      taxPeriod: "2026-08",
      expected: { creditOffsetMinor: 0, payableAfterMinor: Math.max(400 - credit, 0) },
    }),
  ),
  {
    name: "R9 ① 2026-10 uses the earlier-created batch first",
    async setup() {
      await settle("2026-09", 0, 100);
      await settle("2026-08", 0, 100);
      await app().sale("2026-10-05", 150);
    },
    taxPeriod: "2026-10",
    expected: { creditOffsetMinor: 150, payableAfterMinor: 0 },
  },
  {
    name: "a zero statement keeps the payable",
    async setup() {
      await july();
      await app().sale("2026-08-05", 300);
      await app().sale("2026-08-06", -300);
    },
    taxPeriod: "2026-08",
    expected: { creditOffsetMinor: 0, payableAfterMinor: 400 },
  },
  {
    name: "unchanged keeps the payable",
    setup: july,
    taxPeriod: "2026-07",
    expected: { creditOffsetMinor: 0, payableAfterMinor: 400 },
  },
  {
    name: "after a settings change only events past the boundary count (TAX-AC-22)",
    async setup() {
      await july();
      await app().pay("2026-08-10", 400);
      await app().addOtherSettlementAccount();
      await app().configure(otherSettlementAccount);
      await app().sale("2026-08-05", 500);
    },
    taxPeriod: "2026-08",
    expected: { creditOffsetMinor: 0, payableAfterMinor: 500 },
  },
];

/** Preview fingerprint and SHA-256 of the confirm response per case, recorded on main 4f06490. */
const base: Record<string, readonly [fingerprint: string, receipt: string]> = {
  "§4 September uses August's 600 credit and owes 300": [
    "afca9d9294ba7daa052c20bed3777bc02c897c2e4a256b8251296c0c8da4257f",
    "779a4cb620ab8593e046f4462921b07b5b399c8a85e95917f0a9a66f53bf5d61",
  ],
  "§4 August correction of 50 adds to the 300 payable": [
    "2d16be59d4a9ad92dbcd6bafd66c470bd8e203a511f1a6a2b0401ea66c4651dc",
    "70460c20702312e10d2a82fe43e7b4610a12e3d5bf5898aa8b5d81b635155296",
  ],
  "R9 ② −200 against 400 payable": [
    "52062fb23e9595eeea9af4c7dff79b80a09dce1b1ebf6a02f3c4ae031ac8ac62",
    "c22d5263719254c76da7f00ea69a10f4c2b9f30d4ccf5c185d7ebcbde5501dc1",
  ],
  "R9 ② −400 against 400 payable": [
    "7499117dd4caa81b1f9e8b4b11bb561bedaab0df8a257526635a5d2be5498e3b",
    "fb770c7a329a22520db6630c63fddbeaa7111167bf1f5e37662d6b04c17ad72e",
  ],
  "R9 ② −600 against 400 payable": [
    "50324ba65d2053d0043e98559d0ce6025a13e75b0ef6c8229ab3d831d351c184",
    "b509aa3004c25e58382b3528254922ca3559ed3de77592412f46b4670bc79673",
  ],
  "R9 ① 2026-10 uses the earlier-created batch first": [
    "d944474af2e94f754cd7b0616c96e4324ecf80e789d48e301243879ab05a9b3a",
    "234d19e9debe85a8778974a3b08f7289e08a36ae2c915527068840190e970071",
  ],
  "a zero statement keeps the payable": [
    "8e5b67d3546c564d318eb477ca09b7e185b8b25b673c5478e73ab39db43202a6",
    "ba01340a289c2cf6432caa6e7ba1427b980d8dda118772bbca892ea8998f0cc6",
  ],
  "unchanged keeps the payable": [
    "2f689fd7f75919d4b6abcb56b1360b5a837fa46aad0f9696e3edfdbe4cb81a78",
    "05f16e14ff1c12bde39bfcb8d079a0c1294ef5b2b081d53f07588614dbee38df",
  ],
  "after a settings change only events past the boundary count (TAX-AC-22)": [
    "e8572211bef5880792f61f8a284dc6bfdec7dc883208ff806ae19490e5bf0a2f",
    "e20b980c026f623d2fab66b4f314059cc24a723e03b45afd2f4981e2e16c8a96",
  ],
};

describe("statement preview offset and payable", () => {
  it.each(cases)("$name", async ({ name, setup, taxPeriod, expected }) => {
    const [fingerprint, receipt] = base[name] ?? ["", ""];
    await app().configure();
    await setup();
    const request = { company, taxPeriod, accountingDate: taxPeriodEnd(taxPeriod) };
    const before = await app().tax.position(company);
    const preview = await app().tax.previewStatement(request);
    expect(preview).toMatchObject(expected);
    expect(preview.fingerprint).toBe(fingerprint);
    const confirm = {
      ...request,
      fingerprint: preview.fingerprint,
      idempotencyKey: app().tools.id(),
    };
    const result = await app().tax.confirmStatement(confirm);
    expect(digest(result)).toBe(receipt);
    expect(JSON.stringify(await app().tax.confirmStatement(confirm))).toBe(JSON.stringify(result));
    const after = await app().tax.position(company);
    expect(after.payableMinor).toBe(preview.payableAfterMinor);
    const used = creditTotal(before.credits) - creditTotal(after.credits);
    expect(Math.max(used, 0)).toBe(preview.creditOffsetMinor);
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
