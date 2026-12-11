// FAMA-48 (D1141 ⑤, S60 rules 23 and 27) AC 4: `provisionsClaims` is the one place each claim of the
// claim list is decided, and the Copilot instruction carries exactly those claims through the
// registry's `claims` hook, after the fixed instruction. Each contrast is the counterexample the
// task book names.
import { describe, expect, it } from "vitest";
import { provisionsScope } from "../../src/application/ai-interpret-scopes/provisions.ts";
import {
  AiInterpretService,
  calculateProvision,
  interpretInstruction,
  type ProvisionInput,
  percentText,
  provisionsClaims,
} from "../../src/application/index.ts";
import { fa24Contrasts as cases, fa24Provisions as fa24 } from "../../src/textbook/index.ts";

/** The claims for a valid input that calculates. */
function claimsOf(input: ProvisionInput) {
  const result = calculateProvision(input);
  if (result.status !== "calculated") throw new Error(`expected figures, got ${result.status}`);
  return provisionsClaims(input, result);
}

describe("FA-24 claim gate", () => {
  it("case 1: recognised, discounted, a separate asset that is not capped", () => {
    expect(claimsOf(fa24.inputs)).toEqual({
      classification: "recognise",
      likelihood: "90",
      basis: "expectedValue",
      bestEstimate: "105000.00",
      discounted: { carrying: "100000.00", firstYearInterest: "5000.00" },
      undiscounted: false,
      reimbursementAsset: "30000.00",
      reimbursementCapped: false,
    });
  });

  it.each([
    ["disclosedAtFifty", "disclose", "50"],
    ["noneAtFive", "none", "5"],
    ["disclosedAboveFive", "disclose", "5.01"],
  ] as const)("%s: %s at %s%%, nothing measured or recognised", (key, tier, likelihood) => {
    expect(claimsOf(cases[key].inputs)).toMatchObject({
      classification: tier,
      likelihood,
      discounted: null,
      undiscounted: false,
      reimbursementAsset: null,
      reimbursementCapped: false,
    });
  });

  it("cases 2, 2x and 5: each names its own basis", () => {
    expect(claimsOf(cases.single.inputs).basis).toBe("mostLikely");
    expect(claimsOf(cases.population.inputs).basis).toBe("expectedValue");
    expect(claimsOf(cases.midpoint.inputs).basis).toBe("midpoint");
  });

  it("case 9: a rate of 0 leaves C = E, so no present value claim; 9′ is not discounted", () => {
    expect(claimsOf(cases.zeroRate.inputs)).toMatchObject({
      discounted: null,
      undiscounted: false,
    });
    expect(claimsOf(cases.zeroYears.inputs)).toMatchObject({
      discounted: null,
      undiscounted: true,
    });
  });

  it("case 6: not virtually certain, no asset; case 7: the asset is capped at C", () => {
    expect(claimsOf(cases.notCertainAtNinetyFive.inputs).reimbursementAsset).toBeNull();
    expect(claimsOf(cases.capped.inputs)).toMatchObject({
      reimbursementAsset: "100000.00",
      reimbursementCapped: true,
    });
  });

  it("a percentage drops its trailing zeros only", () => {
    expect(["90.00", "50.10", "0", "100", "5.01"].map(percentText)).toEqual([
      "90",
      "50.1",
      "0",
      "100",
      "5.01",
    ]);
  });
});

describe("the registry's claims hook", () => {
  /** The instruction the service sends to the Copilot port for this input. */
  const instructionFor = async (input: ProvisionInput) => {
    const sent: { instruction: string }[] = [];
    const port = {
      complete: async (payload: { instruction: string }) => {
        sent.push(payload);
        return "answer";
      },
    };
    const request = {
      company: "AI",
      month: "2026-01",
      scope: { kind: "provisions", input },
      teaching: true,
      language: "en",
    };
    const reads = { context: () => provisionsScope.read(undefined, request as never) };
    await new AiInterpretService(reads, port as never).interpret(request as never);
    return sent[0]?.instruction ?? "";
  };

  it("adds the claims decided for this result after the fixed instruction", async () => {
    const fixed = interpretInstruction(true, "provisions");
    const instruction = await instructionFor(fa24.inputs);
    expect(instruction.startsWith(`${fixed} Claims allowed for this result:`)).toBe(true);
    expect(instruction).toContain("90%, is above 50%");
    expect(instruction).toContain("the first year's interest is 5000.00");
    expect(instruction).not.toContain("capped");
  });

  it("case 3 never recognises or measures; case 9′ never claims interest", async () => {
    const disclosed = await instructionFor(cases.disclosedAtFifty.inputs);
    expect(disclosed).toContain("disclosed as a contingent liability");
    expect(disclosed).not.toMatch(/a provision is recognised|present value|asset of/);
    const notDiscounted = await instructionFor(cases.zeroYears.inputs);
    expect(notDiscounted).not.toContain("first year's interest is");
    expect(notDiscounted).toContain("no interest to recognise");
  });
});
