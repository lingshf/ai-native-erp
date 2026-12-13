// FAMA-54 (D1183 ③): the interpret scope calculates once — `accepts` only validates, and a valid
// request reaches the model after exactly one calculation (S62 rule 30).
import { fa27FieldErrors as errors, fa27InvestmentProperty as fa27 } from "@erp/core/textbook";
import { beforeAll, describe, expect, it, vi } from "vitest";

/**
 * Fresh modules whose `investmentPropertyClaims` counts its calls: the claims are decided once inside
 * each calculation, so the count is the number of calculations. The reset keeps a shard that
 * loaded the modules earlier from bypassing the counter.
 */
async function countingModules() {
  const claims = "../../src/contracts/investment-property-claims.ts";
  const calls = { count: 0 };
  vi.resetModules();
  vi.doMock(claims, async (original) => {
    const actual =
      await original<typeof import("../../src/contracts/investment-property-claims.ts")>();
    return {
      ...actual,
      investmentPropertyClaims: (...args: Parameters<typeof actual.investmentPropertyClaims>) => {
        calls.count += 1;
        return actual.investmentPropertyClaims(...args);
      },
    };
  });
  const application = await import("../../src/application/index.ts");
  const { investmentPropertyScope } = await import(
    "../../src/application/ai-interpret-scopes/investment-property.ts"
  );
  vi.doUnmock(claims);
  return { calls, application, investmentPropertyScope };
}

describe("FA-27 interpret calculates once (D1183)", () => {
  const request = {
    company: "AI",
    month: "2026-01",
    scope: { kind: "investmentProperty", input: fa27.inputs },
    teaching: false,
    language: "zh",
  } as const;
  let modules: Awaited<ReturnType<typeof countingModules>>;
  beforeAll(async () => {
    modules = await countingModules();
  });

  it("accepts only validates, with no calculation, and rejects field issues", () => {
    const { calls, investmentPropertyScope } = modules;
    calls.count = 0;
    const withInput = (input: unknown) => ({
      ...request,
      scope: { kind: "investmentProperty", input },
    });
    expect(investmentPropertyScope.accepts(request as never)).toBe(true);
    expect(investmentPropertyScope.accepts(withInput(errors.residualNotBelowCost) as never)).toBe(
      false,
    );
    expect(investmentPropertyScope.accepts(withInput(errors.threePlaces) as never)).toBe(false);
    expect(calls.count).toBe(0);
  });

  it("a valid request is calculated exactly once on its way to the model", async () => {
    const { calls, application } = modules;
    const { AiInterpretService, readInterpretContext } = application;
    const port = { complete: async () => "answer" };
    const reads = { context: () => readInterpretContext(undefined as never, request as never) };
    calls.count = 0;
    const answer = await new AiInterpretService(reads, port as never).interpret(request as never);
    expect(answer).toEqual({ status: "answer", text: "answer" });
    expect(calls.count).toBe(1);
  });
});
