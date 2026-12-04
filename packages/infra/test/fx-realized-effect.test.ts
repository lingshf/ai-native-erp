// FX-14 acceptance 1, 2, 4 and 7: every row of E1–E12 carries the direction its own journal booked.
// The journal is the independent evidence: a credit to the realized gain or loss account (6511,
// 6521) is a gain — booking a gain or taking back a loss — and a debit is a loss; a row without a
// realized line is `none`. Previews and receipts are parsed by their HTTP contracts, the preview's
// direction must equal the receipt's, and the journals stay those of the base build (acceptance 7).
// Every case runs twice on the same builders: against the service, and with each service call sent
// through the production HTTP routes (fx-http-service.ts).
import { createHash } from "node:crypto";
import {
  tradeActionPreviewSchema,
  tradeActionReceiptSchema,
  tradeSettlementPreviewSchema,
  tradeSettlementReceiptSchema,
} from "@erp/core/contracts";
import type { TradeFxItemShare } from "@erp/core/domain";
import { describe, expect, it } from "vitest";
import { overHttpService } from "./support/fx-http-service.ts";
import { fxRealizedExamples } from "./support/fx-realized-examples.ts";
import { seedFxSettlementTemplate } from "./support/fx-settlement-steps.ts";
import { useInventoryLedger } from "./support/inventory-ledger.ts";

const env = useInventoryLedger("erp-fx14-effects", seedFxSettlementTemplate);
const examples = fxRealizedExamples(env);
const { journal } = examples.steps;
const realizedAccounts = new Set(["6511", "6521"]);
type Scenario = () => Promise<void>;
const transports: [string, (scenario: Scenario) => Promise<void>][] = [
  ["the service", (scenario) => scenario()],
  ["HTTP", (scenario) => overHttpService(env, scenario)],
];

type Shares = readonly TradeFxItemShare[];
interface Step {
  readonly preview: { fx?: unknown };
  readonly receipt: { fx?: unknown };
  readonly entry: string;
}
const shares = (body: { fx?: unknown }) =>
  ((body.fx as { items?: Shares } | undefined)?.items ?? []) as Shares;
/** `effect:amount` of every realized journal line of `entry`, sorted. */
async function booked(entry: string) {
  const lines = (await journal(entry)) as [string, number, number][];
  return lines
    .filter(([account]) => realizedAccounts.has(account))
    .map(([, debit, credit]) => (credit > 0 ? `gain:${credit}` : `loss:${debit}`))
    .sort();
}
/** `effect:|realized|` of every row with a direction, sorted. */
const directed = (rows: Shares) =>
  rows
    .filter((row) => row.realizedEffect !== "none")
    .map((row) => `${row.realizedEffect}:${Math.abs(row.realizedAccMinor)}`)
    .sort();
/** [realizedAccMinor, realizedEffect] per item id. */
const byItem = (rows: Shares) =>
  Object.fromEntries(rows.map((row) => [row.itemId, [row.realizedAccMinor, row.realizedEffect]]));

/** Checks one step's contracts, preview = receipt directions and journal agreement. */
async function checked(step: Step, kind: "settlement" | "action") {
  const [preview, receipt] =
    kind === "settlement"
      ? [
          tradeSettlementPreviewSchema.parse(step.preview),
          tradeSettlementReceiptSchema.parse(step.receipt),
        ]
      : [
          tradeActionPreviewSchema.parse(step.preview),
          tradeActionReceiptSchema.parse(step.receipt),
        ];
  const rows = shares(receipt);
  expect(shares(preview).map((row) => row.realizedEffect)).toEqual(
    rows.map((row) => row.realizedEffect),
  );
  expect(directed(rows)).toEqual(await booked(step.entry));
  for (const row of rows) expect(row.realizedEffect === "none").toBe(row.realizedAccMinor === 0);
  return byItem(rows);
}

describe.each(transports)("FX-14 realized direction over %s", (_, run) => {
  describe("agrees with the journal (§4 E1–E12)", () => {
    it("E1–E4: AR and AP settlements gain or lose by the item's balance side", async () => {
      await examples.setUp();
      await run(async () => {
        const e1 = await examples.E1();
        expect(await checked(e1, "settlement")).toEqual({ [e1.id]: [10000, "gain"] });
        const e2 = await examples.E2();
        expect(await checked(e2, "settlement")).toEqual({ [e2.id]: [-10000, "loss"] });
        const e3 = await examples.E3();
        const [e3Realized, e3Effect] = (await checked(e3, "settlement"))[e3.id] ?? [];
        expect([Math.abs(Number(e3Realized)), e3Effect]).toEqual([5000, "loss"]);
        expect(await booked(e3.entry)).toEqual(["loss:5000"]);
        const e4 = await examples.E4();
        const [e4Realized, e4Effect] = (await checked(e4, "settlement"))[e4.id] ?? [];
        expect([Math.abs(Number(e4Realized)), e4Effect]).toEqual([5000, "gain"]);
      });
    });

    it("E5: one receipt gains on one invoice and loses on the other", async () => {
      await examples.setUp();
      await run(async () => {
        const e5 = await examples.E5();
        const [a, b] = e5.ids as [string, string];
        expect(await checked(e5, "settlement")).toEqual({
          [a]: [10000, "gain"],
          [b]: [-10000, "loss"],
        });
        expect(await booked(e5.entry)).toEqual(["gain:10000", "loss:10000"]);
      });
    });

    it("E6, E9, E11: advance, prepayment and credit-note netting follow the target's difference", async () => {
      await examples.setUp();
      await run(async () => {
        for (const [build, effect] of [
          [examples.E6, "loss"],
          [examples.E9, "gain"],
          [examples.E11, "loss"],
        ] as const) {
          const step = await build();
          const [source, target] = step.ids as [string, string];
          expect(await checked(step, "action")).toEqual({
            [source]: [0, "none"],
            [target]: [effect === "gain" ? 10000 : -10000, effect],
          });
        }
      });
    });

    it("E7, E8, E10, E12: a reversal flips the direction of what it reverses", async () => {
      await examples.setUp();
      await run(async () => {
        const e7 = await examples.reverseSettlement(await examples.E1());
        const e8Source = await examples.E3();
        const e8 = await examples.reverseSettlement(e8Source);
        const e10 = await examples.reverseNetting(await examples.E9());
        const e12Source = await examples.E11();
        const e12 = await examples.reverseNetting(e12Source);
        const effects = async (step: Step) =>
          Object.values(await checked(step, "action")).filter(([, effect]) => effect !== "none");
        expect(await effects(e7)).toEqual([[-10000, "loss"]]);
        expect(await booked(e7.entry)).toEqual(["loss:10000"]);
        expect(
          (await effects(e8)).map(([amount, effect]) => [Math.abs(Number(amount)), effect]),
        ).toEqual([[5000, "gain"]]);
        expect(await effects(e10)).toEqual([[-10000, "loss"]]);
        expect(await effects(e12)).toEqual([[10000, "gain"]]);
        expect(await booked(e12.entry)).toEqual(["gain:10000"]);
      });
    });

    it("an advance cancellation releases no difference: every row is none", async () => {
      await examples.setUp();
      await run(async () => {
        const cancelled = await examples.cancelledAdvance();
        const rows = Object.values(await checked(cancelled, "action"));
        expect(rows.length).toBeGreaterThan(0);
        expect(rows.every(([amount, effect]) => amount === 0 && effect === "none")).toBe(true);
      });
    });
  });

  describe("acceptance 7: posting is unchanged", () => {
    it("posts E1–E12 with the same journal lines as the base build", async () => {
      await examples.setUp();
      await run(async () => {
        const e1 = await examples.E1();
        const e3 = await examples.E3();
        const e9 = await examples.E9();
        const e11 = await examples.E11();
        const steps = [
          e1,
          await examples.E2(),
          e3,
          await examples.E4(),
          await examples.E5(),
          await examples.E6(),
          await examples.reverseSettlement(e1),
          await examples.reverseSettlement(e3),
          e9,
          await examples.reverseNetting(e9),
          e11,
          await examples.reverseNetting(e11),
        ];
        const lines = [];
        for (const step of steps) lines.push(await journal(step.entry));
        const hash = createHash("sha256").update(JSON.stringify(lines)).digest("hex");
        // Pinned from the same test run on the base build 797db51 (see the FX-14 PR).
        expect(hash).toBe("dc7a74a932a1d872833c246fb35f677c217497217159eec1f2d3945973a757e9");
      });
    });
  });
});
