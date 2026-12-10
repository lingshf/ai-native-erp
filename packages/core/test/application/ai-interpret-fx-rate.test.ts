// AI-28 (D1105 §2, §3, D1116) AC2, AC3: five keyed reads, the row one of them, whatever its day
// holds; `trend` compares per-unit rates exactly; `example` is `convertToAccounting`'s amount,
// rounded half away from zero.
import { afterEach, describe, expect, it } from "vitest";
import { convertToAccounting } from "../../src/domain/index.ts";
import type { MasterDataRepository } from "../../src/application/index.ts";
import {
  perUnitText,
  rateTrend,
  readFxRateContext,
} from "../../src/application/ai-interpret-scopes/fx-rate.ts";
import { aiHttpFixture } from "../../../infra/test/support/ai-http.ts";
import {
  addRates,
  fxRateBody,
  fxService,
} from "../../../infra/test/support/ai-interpret-fx-rate.ts";

type Fixture = Awaited<ReturnType<typeof aiHttpFixture>>;
let fixture: Fixture | undefined;
afterEach(async () => {
  await fixture?.close();
  fixture = undefined;
});

async function usdFixture() {
  fixture = await aiHttpFixture({ complete: async () => "unused" }, "copilot");
  await fxService(fixture).registerCurrency("AI", { code: "USD", scale: 2 });
  return fixture;
}

/** Reads the context through a repository that records every call and every `fxRates` filter. */
async function countedRead(target: Fixture, scope: object) {
  const filters: unknown[] = [];
  const calls: string[] = [];
  const context = await target.store.read((repo) => {
    const counted = new Proxy(repo, {
      get(object, key, receiver) {
        const value = Reflect.get(object, key, receiver);
        if (typeof value !== "function") return value;
        return (...args: unknown[]) => {
          calls.push(String(key));
          if (key === "fxRates") filters.push(args[1]);
          return value.apply(object, args);
        };
      },
    }) as MasterDataRepository;
    return readFxRateContext(counted, fxRateBody(scope) as never);
  });
  return { context, filters, calls };
}

const rate = (rateE8: bigint, factor: bigint) => ({
  type: "spot" as const,
  currency: "USD",
  effectiveDate: "2026-03-10",
  version: 1,
  rateE8,
  factor,
  note: "",
  recordedAt: "",
});

describe("readFxRateContext", () => {
  it("AC2: reads version 1 and 75 of a 150-version day with one keyed fxRates call each", async () => {
    const target = await usdFixture();
    const day = { type: "spot", currency: "USD", validFrom: "2026-03-10", factor: 1 } as const;
    await addRates(
      target,
      Array.from({ length: 150 }, (_, index) => ({ ...day, rate: `7.${100 + index}` })),
    );
    for (const version of [1, 75]) {
      const scope = { currency: "USD", version, correctedByShown: 150 };
      const { context, filters, calls } = await countedRead(target, scope);
      expect(context.row).toEqual({
        validFrom: "2026-03-10",
        version,
        rate: `7.${99 + version}00000`,
        factor: 1,
      });
      expect(filters).toEqual([
        {
          type: "spot",
          currency: "USD",
          from: "2026-03-10",
          to: "2026-03-10",
          cursor: `2026-03-10.${version - 1}`,
          limit: 1,
        },
      ]);
      // D1116: five reads in all, whatever the day holds.
      expect(calls.sort()).toEqual([
        "company",
        "currency",
        "effectiveFxRate",
        "effectiveFxRate",
        "fxRates",
      ]);
    }
  }, 60_000);

  it("AC3: the example rounds a half cent away from zero, as convertToAccounting does", async () => {
    const target = await usdFixture();
    const day = { type: "spot", currency: "USD", validFrom: "2026-03-10" } as const;
    await addRates(target, [{ ...day, rate: "0.000125", factor: 1 }]);
    const { context } = await countedRead(target, { currency: "USD", correctedByShown: null });
    const conversion = { rateE8: 12_500n, factor: 1n, transactionScale: 2, accountingScale: 2 };
    expect(convertToAccounting(100_000n, conversion)).toEqual({ ok: true, amountMinor: 13n });
    expect(context.example).toBe("0.13");
    expect(context.perUnit).toBe("0.000125000000");
  }, 60_000);
});

describe("rateTrend and perUnitText", () => {
  it("AC3: compares per unit by cross-multiplication of the stored rates", () => {
    const fivePerHundred = rate(500_000_000n, 100n);
    const fiveHundredths = rate(5_000_000n, 1n);
    expect(rateTrend(fiveHundredths, fivePerHundred)).toBe("flat");
    expect(rateTrend(rate(510_000_000n, 100n), fiveHundredths)).toBe("up");
    expect(rateTrend(fiveHundredths, rate(510_000_000n, 100n))).toBe("down");
    expect(rateTrend(fiveHundredths, null)).toBeNull();
    expect(perUnitText(rate(1n, 10000n))).toBe("0.000000000001");
    expect(perUnitText(rate(123_456_789_012n, 1n))).toBe("1234.567890120000");
  });
});
